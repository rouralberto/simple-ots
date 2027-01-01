'use strict';

const assert = require('node:assert/strict');
const { execFileSync, spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { after, before, describe, test } = require('node:test');

// Without PHP these tests are skipped, except in CI, where a silent skip would hide a broken setup.
const hasPhp = spawnSync('php', ['-v']).status === 0;
const skip = !hasPhp && !process.env.CI ? 'php is not installed' : false;

const CIPHERTEXT = Buffer.alloc(64, 7).toString('base64');
const PROXY = '127.0.0.1'; // The tests connect from here, so trusting it lets them pick a client IP.

/**
 * Runs the app on PHP's built-in server, from a copy so that a development database is never touched.
 */
async function startServer(env) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'simple-ots-'));
    fs.cpSync(path.join(__dirname, '../html'), path.join(dir, 'html'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'db'));

    const port = await new Promise((resolve) => {
        const probe = net.createServer().listen(0, '127.0.0.1', () => {
            const { port } = probe.address();
            probe.close(() => resolve(port));
        });
    });
    const php = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', path.join(dir, 'html')], {
        env: {
            ...process.env,
            PHP_INI_SCAN_DIR: path.delimiter + path.join(__dirname, '../docker'), // The image's settings, on top of the local ones
            AUTH_IPS: '',
            TRUSTED_PROXIES: '',
            ...env,
        },
        stdio: 'ignore',
    });
    const url = `http://127.0.0.1:${port}`;

    for (let attempt = 0; ; attempt++) {
        try {
            await fetch(`${url}/app.js`);
            break;
        } catch (e) {
            if (attempt === 100) throw new Error('the PHP server did not start');
            await new Promise((resolve) => setTimeout(resolve, 100));
        }
    }

    return {
        url,
        database: path.join(dir, 'db/db.sqlite'),
        stop() {
            php.kill();
            fs.rmSync(dir, { recursive: true, force: true });
        },
    };
}

describe('server', { skip }, () => {
    let server;
    let lastIp = 0;

    before(async () => {
        server = await startServer({ TRUSTED_PROXIES: PROXY });
    });
    after(() => server?.stop());

    // Each client has its own IP, so the tests don't use up each other's rate limit.
    async function openCreatePage(ip = `192.0.2.${++lastIp}`) {
        const response = await fetch(server.url, { headers: { 'X-Forwarded-For': ip } });
        const html = await response.text();
        return {
            ip,
            cookie: response.headers.get('set-cookie').split(';')[0],
            token: html.match(/data-csrf-token="(\w+)"/)[1],
        };
    }

    function write({ ip, cookie, token }, body = {}) {
        return fetch(`${server.url}/write/`, {
            method: 'POST',
            headers: { 'X-Forwarded-For': ip, Cookie: cookie, 'X-CSRF-Token': token },
            body: JSON.stringify({ secret: CIPHERTEXT, expiry: 3600, ...body }),
        });
    }

    async function createSecret(client) {
        const response = await write(client);
        assert.equal(response.status, 201);
        return (await response.json()).uuid;
    }

    function reveal({ ip }, uuid) {
        return fetch(`${server.url}/read/`, {
            method: 'POST',
            headers: { 'X-Forwarded-For': ip },
            body: JSON.stringify({ uuid }),
        });
    }

    test('a secret is returned once, then it is gone', async () => {
        const client = await openCreatePage();
        const uuid = await createSecret(client);

        const first = await reveal(client, uuid);
        assert.equal(first.status, 200);
        assert.deepEqual(await first.json(), { secret: CIPHERTEXT });
        assert.equal((await reveal(client, uuid)).status, 404);
    });

    test('opening the link does not use up the secret', async () => {
        const client = await openCreatePage();
        const uuid = await createSecret(client);
        const headers = { 'X-Forwarded-For': client.ip };

        assert.equal((await fetch(`${server.url}/?read=${uuid}`, { headers })).status, 200);
        assert.equal((await fetch(`${server.url}/?uuid=${uuid}`, { headers })).status, 200); // Legacy link
        assert.equal((await fetch(`${server.url}/read/`, { headers })).status, 405);
        assert.equal((await reveal(client, uuid)).status, 200);
    });

    test('an expired secret cannot be opened', async () => {
        const client = await openCreatePage();
        const uuid = await createSecret(client);
        execFileSync('php', ['-r', `
            (new PDO('sqlite:' . $argv[1]))->exec("UPDATE secrets SET createdAt = datetime('now', '-1 hour')");
        `, server.database]);

        assert.equal((await reveal(client, uuid)).status, 404);
    });

    test('plaintext and unknown expiry times are rejected', async () => {
        const client = await openCreatePage();

        assert.equal((await write(client, { secret: 'my password' })).status, 400);
        assert.equal((await write(client, { expiry: 3601 })).status, 400);
    });

    test('creating a secret needs the CSRF token of the session', async () => {
        const client = await openCreatePage();
        const other = await openCreatePage();

        assert.equal((await write({ ...client, token: '' })).status, 403);
        assert.equal((await write({ ...client, token: other.token })).status, 403);
    });

    test('a CSRF token works for one secret, and the response carries the next one', async () => {
        const client = await openCreatePage();
        const response = await write(client);
        assert.equal(response.status, 201);
        const { csrfToken } = await response.json();

        assert.equal((await write(client)).status, 403);
        assert.equal((await write({ ...client, token: csrfToken })).status, 201);
    });

    test('the 31st request in a window is refused', async () => {
        const headers = { 'X-Forwarded-For': '198.51.100.1' };
        for (let i = 1; i <= 30; i++) {
            assert.equal((await fetch(server.url, { headers })).status, 200, `request ${i}`);
        }

        assert.equal((await fetch(server.url, { headers })).status, 429);
    });
});

describe('access control', { skip }, () => {
    async function statusFor(env, clientIp) {
        const server = await startServer(env);
        try {
            return (await fetch(server.url, { headers: { 'X-Forwarded-For': clientIp } })).status;
        } finally {
            server.stop();
        }
    }

    test('only clients in AUTH_IPS can create secrets', async () => {
        const env = { AUTH_IPS: '10.0.0.0/9,2001:db8::/32', TRUSTED_PROXIES: PROXY };

        assert.equal(await statusFor(env, '10.127.0.1'), 200);
        assert.equal(await statusFor(env, '10.128.0.1'), 403);
        assert.equal(await statusFor(env, '2001:db8::1'), 200);
        assert.equal(await statusFor(env, '2001:db9::1'), 403);
    });

    test('a mistyped CIDR range matches nobody', async () => {
        for (const range of ['10.0.0.0/', '10.0.0.0/x', '10.0.0.0/33', '10.0.0.0/-8', '10.0.0/8']) {
            assert.equal(await statusFor({ AUTH_IPS: range, TRUSTED_PROXIES: PROXY }, '10.0.0.0'), 403, range);
        }
    });

    test('a page opened from an allowed IP cannot create secrets from another one', async () => {
        const server = await startServer({ AUTH_IPS: '10.0.0.0/8', TRUSTED_PROXIES: PROXY });
        try {
            const page = await fetch(server.url, { headers: { 'X-Forwarded-For': '10.0.0.1' } });
            const cookie = page.headers.get('set-cookie').split(';')[0];
            const token = (await page.text()).match(/data-csrf-token="(\w+)"/)[1];
            const writeFrom = (ip) => fetch(`${server.url}/write/`, {
                method: 'POST',
                headers: { 'X-Forwarded-For': ip, Cookie: cookie, 'X-CSRF-Token': token },
                body: JSON.stringify({ secret: CIPHERTEXT, expiry: 3600 }),
            });

            assert.equal((await writeFrom('192.0.2.1')).status, 403);
            assert.equal((await writeFrom('10.0.0.1')).status, 201);
        } finally {
            server.stop();
        }
    });

    test('X-Forwarded-For is ignored unless it comes from a trusted proxy', async () => {
        assert.equal(await statusFor({ AUTH_IPS: '10.0.0.0/8' }, '10.0.0.1'), 403);
    });
});

describe('database failure', { skip }, () => {
    test('is answered with a 500 that reveals nothing, not with a success', async () => {
        const server = await startServer({});
        try {
            fs.writeFileSync(server.database, 'not a database '.repeat(100));

            for (const page of ['/', '/write/', '/read/']) {
                const response = await fetch(server.url + page, { method: page === '/' ? 'GET' : 'POST' });
                assert.equal(response.status, 500, page);
                assert.doesNotMatch(await response.text(), /PDOException|common\.php/, page);
            }
        } finally {
            server.stop();
        }
    });
});
