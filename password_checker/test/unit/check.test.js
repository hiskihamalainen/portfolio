import test from 'node:test';
import assert from 'node:assert/strict';
import { check, length } from '../../src/check.js';
import { generate, ALPHABET } from '../../src/generate.js';

const failed = (password, options) =>
  check(password, options).rules.filter((r) => !r.passed).map((r) => r.id);

test('boundary: 14 characters fail, 15 pass', () => {
  assert.deepEqual(failed('abcdefghijklmn'), ['length']);
  assert.equal(check('abcdefghijklmno').ok, true);
});

test('boundary with MFA: 7 characters fail, 8 pass', () => {
  assert.equal(check('abcdefg', { mfa: true }).ok, false);
  assert.equal(check('abcdefgh', { mfa: true }).ok, true);
});

test('code points are counted after NFC normalization', () => {
  assert.equal(length('🔒🔑'), 2);
  assert.equal(length('a\u0308'), 1);
});

test('spaces and non-ASCII letters are allowed', () => {
  assert.equal(check('hölmö pöllö söi yöllä').ok, true);
});

test('common passwords and repeated patterns are rejected', () => {
  assert.ok(failed('PasswordPassword').includes('common'));
  assert.ok(failed('abcabcabcabcabc').includes('repeat'));
});

test('username or service name is rejected, short words are ignored', () => {
  assert.deepEqual(failed('my Hiski passphrase', { context: ['hiski'] }), ['context']);
  assert.equal(check('a long enough passphrase', { context: ['a', ''] }).ok, true);
});

test('generated passwords have the right length and alphabet', () => {
  const password = generate();
  assert.equal(password.length, 20);
  assert.ok([...password].every((c) => ALPHABET.includes(c)));
  assert.equal(check(password).ok, true);
});

test('generator rejects bytes that would cause modulo bias', () => {
  const bytes = [255, 0];
  assert.equal(generate(1, (a) => { a[0] = bytes.shift(); }), ALPHABET[0]);
});
