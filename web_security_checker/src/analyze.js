// Pure function: response data in, findings out.
const SIX_MONTHS = 15552000;

export function analyze({ url, headers, tls, redirectsToHttps, now = Date.now() }) {
  const findings = [];
  const add = (id, level, title, detail, fix = '') => findings.push({ id, level, title, detail, fix });
  const header = (name) => String(headers[name] ?? '');
  const secure = url.protocol === 'https:';

  if (!secure) add('https', 'fail', 'HTTPS', 'The final page is served without encryption.', 'Redirect everything to HTTPS.');
  else if (redirectsToHttps === false) add('https', 'fail', 'HTTP redirect', 'Plain HTTP does not redirect to HTTPS.', 'Add a permanent redirect to HTTPS.');
  else if (redirectsToHttps === null) add('https', 'info', 'HTTP redirect', 'Plain HTTP did not answer, so the redirect was not checked.');
  else add('https', 'pass', 'HTTP redirect', 'HTTP redirects to HTTPS.');

  if (tls) {
    const days = Math.floor((Date.parse(tls.validTo) - now) / 86400000);
    if (!tls.authorized) add('certificate', 'fail', 'Certificate', `Not trusted: ${tls.error}.`, 'Install a valid certificate with the full chain.');
    else if (days < 14) add('certificate', 'warn', 'Certificate', `Expires in ${days} days.`, 'Renew it and automate renewal.');
    else add('certificate', 'pass', 'Certificate', `Valid for ${days} more days.`);
    const modern = ['TLSv1.2', 'TLSv1.3'].includes(tls.protocol);
    add('tls', modern ? 'pass' : 'fail', 'TLS version', `Connected with ${tls.protocol}.`, modern ? '' : 'Require TLS 1.2 or newer.');
  }

  if (secure) {
    const age = Number(/max-age="?(\d+)/i.exec(header('strict-transport-security'))?.[1] ?? 0);
    if (age >= SIX_MONTHS) add('hsts', 'pass', 'HSTS', 'Enabled for at least six months.');
    else add('hsts', age ? 'warn' : 'fail', 'HSTS', age ? 'The max-age is short.' : 'Missing or disabled.', 'Strict-Transport-Security: max-age=31536000');
  }

  const csp = header('content-security-policy').toLowerCase();
  const directives = Object.fromEntries(csp.split(';').map((d) => d.trim().split(/\s+/)).map(([name, ...values]) => [name, values]));
  const scripts = directives['script-src'] ?? directives['default-src'];
  if (!csp) add('csp', 'fail', 'Content Security Policy', 'Missing.', "Start with: default-src 'self'");
  else if (!scripts || scripts.some((v) => ["'unsafe-inline'", "'unsafe-eval'", '*'].includes(v))) {
    add('csp', 'warn', 'Content Security Policy', 'Present, but it does not restrict scripts tightly.', 'Limit script sources and remove unsafe values.');
  } else add('csp', 'pass', 'Content Security Policy', 'Present and restricts scripts.');

  const framing = directives['frame-ancestors'] ? !directives['frame-ancestors'].includes('*')
    : /^(deny|sameorigin)$/i.test(header('x-frame-options').trim());
  add('framing', framing ? 'pass' : 'fail', 'Clickjacking protection', framing ? 'Framing is restricted.' : 'Other sites may frame this page.', framing ? '' : "Content-Security-Policy: frame-ancestors 'none'");

  const nosniff = header('x-content-type-options').trim().toLowerCase() === 'nosniff';
  add('nosniff', nosniff ? 'pass' : 'fail', 'MIME sniffing', nosniff ? 'Disabled.' : 'The browser may guess file types.', nosniff ? '' : 'X-Content-Type-Options: nosniff');

  const referrer = header('referrer-policy').toLowerCase();
  const strict = referrer !== '' && !referrer.includes('unsafe-url');
  add('referrer', strict ? 'pass' : 'warn', 'Referrer Policy', strict ? `Set to ${referrer}.` : 'Missing or too permissive.', strict ? '' : 'Referrer-Policy: strict-origin-when-cross-origin');

  // Only cookie names are reported, never values.
  for (const cookie of [headers['set-cookie'] ?? []].flat()) {
    const [pair, ...attributes] = cookie.split(';').map((p) => p.trim());
    const flags = attributes.map((a) => a.split('=')[0].toLowerCase());
    const missing = ['Secure', 'HttpOnly', 'SameSite'].filter((f) => !flags.includes(f.toLowerCase()));
    const name = pair.split('=')[0];
    add('cookie', missing.length ? 'warn' : 'pass', `Cookie ${name}`, missing.length ? `Missing ${missing.join(', ')}.` : 'All three flags set.', missing.length ? 'Add the flags if the cookie does not need to be read or sent without them.' : '');
  }
  return findings;
}
