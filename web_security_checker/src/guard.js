// SSRF protection: only public addresses may be contacted.
import { BlockList, isIP } from 'node:net';
import { lookup } from 'node:dns/promises';

const blocked4 = new BlockList();
for (const [net, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
]) blocked4.addSubnet(net, bits);

// IPv6: allow global unicast only, minus special ranges inside it.
const global6 = new BlockList();
global6.addSubnet('2000::', 3, 'ipv6');
const special6 = new BlockList();
for (const [net, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]]) {
  special6.addSubnet(net, bits, 'ipv6');
}

export function isPublic(address) {
  const family = isIP(address);
  if (family === 4) return !blocked4.check(address);
  if (family === 6) return global6.check(address, 'ipv6') && !special6.check(address, 'ipv6');
  return false;
}

export class UserError extends Error {}

export function parseTarget(input) {
  const text = String(input ?? '').trim();
  let url;
  try {
    url = new URL(text.includes('://') ? text : `https://${text}`);
  } catch {
    throw new UserError('That is not a valid address.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) throw new UserError('Only http and https are supported.');
  if (url.username || url.password) throw new UserError('Remove the username and password from the address.');
  if (url.port) throw new UserError('Only the default ports 80 and 443 are allowed.');
  return url;
}

// Returns a checked address. The caller connects to exactly this address,
// so a second DNS answer cannot redirect the connection (DNS rebinding).
export async function resolveSafe(hostname, resolve = lookup) {
  const host = hostname.replace(/^\[|\]$/g, '');
  let addresses;
  try {
    addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await resolve(host, { all: true });
  } catch {
    throw new UserError('The host name was not found.');
  }
  if (!addresses.length || !addresses.every((a) => isPublic(a.address))) {
    throw new UserError('Private and local addresses are not allowed.');
  }
  return addresses[0];
}
