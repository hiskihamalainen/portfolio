import test from 'node:test';
import assert from 'node:assert/strict';
import { sha1Hex, breachCount } from '../../src/pwned.js';

// SHA-1("password"), a well-known test value
const HASH = '5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8';
const reply = (body, status = 200) => async () => new Response(body, { status });

test('SHA-1 is computed correctly', async () => {
  assert.equal(await sha1Hex('password'), HASH);
});

test('only 5 characters of the hash leave the browser', async () => {
  let url;
  await breachCount('password', async (u) => { url = u; return new Response(''); });
  assert.equal(url, 'https://api.pwnedpasswords.com/range/5BAA6');
});

test('a match returns the breach count', async () => {
  assert.equal(await breachCount('password', reply(`0000:1\r\n${HASH.slice(5)}:42\r\n`)), 42);
});

test('no match returns zero', async () => {
  assert.equal(await breachCount('password', reply('0000:1')), 0);
});

test('a service error does not look like a clean result', async () => {
  await assert.rejects(breachCount('password', reply('', 503)), /503/);
});
