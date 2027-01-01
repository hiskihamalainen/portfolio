import test from 'node:test';
import assert from 'node:assert/strict';
import { isPublic, parseTarget, resolveSafe } from '../../src/guard.js';
import { scan } from '../../src/scan.js';

test('private, local and special addresses are blocked', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254',
    '0.0.0.0', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '2002:7f00:1::']) {
    assert.equal(isPublic(ip), false, ip);
  }
  assert.equal(isPublic('93.184.215.14'), true);
  assert.equal(isPublic('2606:4700::1111'), true);
});

test('tricky spellings of localhost are blocked', async () => {
  for (const input of ['localhost', '2130706433', '0x7f.1', '[::1]']) {
    const resolve = async () => [{ address: '127.0.0.1', family: 4 }];
    await assert.rejects(resolveSafe(parseTarget(input).hostname, resolve), /Private/, input);
  }
});

test('one private address among public ones blocks the host', async () => {
  const resolve = async () => [{ address: '93.184.215.14', family: 4 }, { address: '10.0.0.1', family: 4 }];
  await assert.rejects(resolveSafe('example.com', resolve), /Private/);
});

test('other schemes, ports and credentials are rejected', () => {
  for (const input of ['file:///etc/passwd', 'ftp://example.com', 'example.com:8080', 'https://a:b@example.com', '']) {
    assert.throws(() => parseTarget(input), input);
  }
});

test('a redirect to a private address is not followed', async () => {
  const requested = [];
  const deps = {
    resolve: async () => [{ address: '93.184.215.14', family: 4 }],
    request: async (url) => {
      requested.push(url.hostname);
      return { status: 302, headers: { location: 'http://127.0.0.1/admin' } };
    },
  };
  await assert.rejects(scan('example.com', deps), /Private/);
  assert.deepEqual(requested, ['example.com']);
});
