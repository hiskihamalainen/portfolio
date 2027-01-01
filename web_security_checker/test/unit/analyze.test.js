import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../../src/analyze.js';

const now = Date.parse('2027-01-01T00:00:00Z');
const good = {
  url: new URL('https://example.com/'),
  redirectsToHttps: true,
  now,
  tls: { protocol: 'TLSv1.3', authorized: true, validTo: '2027-06-01T00:00:00Z' },
  headers: {
    'strict-transport-security': 'max-age=31536000',
    'content-security-policy': "default-src 'self'; frame-ancestors 'none'",
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
  },
};
const level = (input, id) => analyze(input).find((f) => f.id === id).level;

test('a well configured site passes everything', () => {
  assert.ok(analyze(good).every((f) => f.level === 'pass'));
});

test('missing headers are findings', () => {
  const bare = { ...good, headers: {} };
  for (const id of ['hsts', 'csp', 'framing', 'nosniff']) assert.equal(level(bare, id), 'fail', id);
});

test('unsafe-inline scripts give a warning', () => {
  const headers = { ...good.headers, 'content-security-policy': "script-src 'unsafe-inline'" };
  assert.equal(level({ ...good, headers }, 'csp'), 'warn');
});

test('certificate: untrusted fails, expiring soon warns', () => {
  assert.equal(level({ ...good, tls: { ...good.tls, authorized: false } }, 'certificate'), 'fail');
  assert.equal(level({ ...good, tls: { ...good.tls, validTo: '2027-01-10T00:00:00Z' } }, 'certificate'), 'warn');
});

test('cookie values never appear in the report', () => {
  const headers = { ...good.headers, 'set-cookie': ['session=topsecret; Secure'] };
  const report = analyze({ ...good, headers });
  assert.match(JSON.stringify(report), /Missing HttpOnly, SameSite/);
  assert.doesNotMatch(JSON.stringify(report), /topsecret/);
});
