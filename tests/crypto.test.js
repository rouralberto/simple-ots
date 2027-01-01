'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

// crypto.js is a plain browser script, so run it as one and hand back the object it defines.
const source = fs.readFileSync(path.join(__dirname, '../html/crypto.js'), 'utf8');
const OTSCrypto = vm.runInThisContext(`(() => { ${source}; return OTSCrypto; })()`);

test('a secret survives the round trip through the link and the server', async () => {
    const plaintext = 'contraseña 🔑\n密码\tรหัส ' + 'x'.repeat(20000);
    const key = await OTSCrypto.generateKey();
    const keyString = await OTSCrypto.exportKey(key);
    const encrypted = await OTSCrypto.encrypt(plaintext, key);

    assert.ok(OTSCrypto.isValidKeyString(keyString));
    assert.equal(await OTSCrypto.decrypt(encrypted, await OTSCrypto.importKey(keyString)), plaintext);
});

// Made with Node's crypto, not with crypto.js. If this fails, links already sent have stopped working.
test('the key and ciphertext formats have not changed', async () => {
    const key = await OTSCrypto.importKey('__z59vPw7ern5OHe29jV0s_MycbDwL26t7SxrquopaI');
    const encrypted = 'AAECAwQFBgcICQoLs6FQp8mXSxhUGJGrLd/SjDSA1qQ8Jx1MZapUVFzq1Y4=';

    assert.equal(await OTSCrypto.decrypt(encrypted, key), 'contraseña 🔑');
});

test('a wrong key or altered ciphertext is rejected', async () => {
    const key = await OTSCrypto.generateKey();
    const encrypted = await OTSCrypto.encrypt('secret', key);
    const altered = Buffer.from(encrypted, 'base64');
    altered[12] ^= 1;

    await assert.rejects(OTSCrypto.decrypt(encrypted, await OTSCrypto.generateKey()));
    await assert.rejects(OTSCrypto.decrypt(altered.toString('base64'), key));
});

test('an incomplete or damaged key is noticed before the secret is opened', () => {
    for (const key of [null, '', 'A'.repeat(42), 'A'.repeat(44), 'A'.repeat(42) + '.']) {
        assert.equal(OTSCrypto.isValidKeyString(key), false, `accepted ${key}`);
    }
});
