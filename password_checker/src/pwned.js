// Have I Been Pwned, k-anonymity: only the first 5 characters of the
// SHA-1 hash are sent, never the password or the full hash.
export async function sha1Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-1', bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

export async function breachCount(password, fetchFn = fetch) {
  const hash = await sha1Hex(password.normalize('NFC'));
  const response = await fetchFn(
    `https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`,
    { headers: { 'Add-Padding': 'true' }, signal: AbortSignal.timeout(8000) },
  );
  if (!response.ok) {
    throw new Error(`Breach lookup failed (${response.status})`);
  }
  const suffix = hash.slice(5);
  for (const line of (await response.text()).split('\n')) {
    const [candidate, count] = line.trim().split(':');
    if (candidate === suffix) return Number(count);
  }
  return 0;
}
