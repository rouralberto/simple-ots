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
    const plaintext = 'password 🔑\n\t£100 ' + 'x'.repeat(20000);
    const key = await OTSCrypto.generateKey();
    const keyString = await OTSCrypto.exportKey(key);
    const encrypted = await OTSCrypto.encrypt(plaintext, key);

    assert.ok(OTSCrypto.isValidKeyString(keyString));
    assert.equal(await OTSCrypto.decrypt(encrypted, await OTSCrypto.importKey(keyString)), plaintext);
});

// Made with Node's crypto, not with crypto.js. If this fails, links already sent have stopped working.
test('the key and ciphertext formats have not changed', async () => {
    const key = await OTSCrypto.importKey('__z59vPw-ern5OHe29jV0s_MycbDwL26t7SxrquopaI');
    const encrypted = 'AAECAwQFBgcICQoLwANjYEXo1Sg+mE9Axs1UR+jT0xkyPOjr/pbv+9A=';

    assert.equal(await OTSCrypto.decrypt(encrypted, key), 'password 🔑');
});

test('a wrong key is rejected', async () => {
    const encrypted = await OTSCrypto.encrypt('secret', await OTSCrypto.generateKey());

    await assert.rejects(OTSCrypto.decrypt(encrypted, await OTSCrypto.generateKey()));
});

test('an incomplete or damaged key is noticed before the secret is opened', () => {
    for (const key of [null, '', 'A'.repeat(42), 'A'.repeat(44), 'A'.repeat(42) + '.']) {
        assert.equal(OTSCrypto.isValidKeyString(key), false, `accepted ${key}`);
    }
});
