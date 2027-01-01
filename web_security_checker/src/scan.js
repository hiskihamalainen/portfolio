import http from 'node:http';
import https from 'node:https';
import { parseTarget, resolveSafe, UserError } from './guard.js';
import { analyze } from './analyze.js';

// One GET request. Only headers and TLS details are read, never the body.
export function request(url, { address, family }) {
  const client = url.protocol === 'https:' ? https : http;
  return new Promise((done, fail) => {
    const req = client.get(url, {
      agent: false,
      // Invalid certificates are reported as findings instead of failing here.
      rejectUnauthorized: false,
      lookup: (host, options, callback) =>
        options.all ? callback(null, [{ address, family }]) : callback(null, address, family),
      signal: AbortSignal.timeout(8000),
      headers: { 'User-Agent': 'web-security-checker/1.0' },
    }, (res) => {
      const { socket } = res;
      const tls = url.protocol === 'https:' ? {
        protocol: socket.getProtocol(),
        authorized: socket.authorized,
        error: socket.authorizationError ? String(socket.authorizationError) : null,
        validTo: socket.getPeerCertificate().valid_to,
      } : null;
      done({ status: res.statusCode, headers: res.headers, tls });
      res.destroy();
    });
    req.on('error', () => fail(new UserError(`Could not connect to ${url.host}.`)));
  });
}

async function follow(start, deps) {
  let url = start;
  for (let hop = 0; hop <= 5; hop += 1) {
    // Every redirect target is validated again.
    const target = await resolveSafe(url.hostname, deps.resolve);
    const response = await deps.request(url, target);
    const { location } = response.headers;
    if (response.status < 300 || response.status >= 400 || !location) return { url, ...response };
    url = parseTarget(new URL(location, url).href);
  }
  throw new UserError('Too many redirects.');
}

export async function scan(input, deps = { request }) {
  const { hostname } = parseTarget(input);
  const path = parseTarget(input).pathname;
  const final = await follow(new URL(path, `https://${hostname}`), deps);

  let redirectsToHttps = null; // null: plain HTTP did not answer
  try {
    const plain = await follow(new URL(path, `http://${hostname}`), deps);
    redirectsToHttps = plain.url.protocol === 'https:';
  } catch (error) {
    if (!(error instanceof UserError)) throw error;
  }
  return { url: final.url.href, status: final.status, findings: analyze({ ...final, redirectsToHttps }) };
}
