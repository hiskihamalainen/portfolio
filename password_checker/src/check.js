// Rules follow NIST SP 800-63B-4, section 3.1.1.2:
// length and a blocklist matter, composition rules are not used.
export const MIN_SINGLE = 15;
export const MIN_MFA = 8;

// Small demo list. The breach lookup (pwned.js) covers far more.
const COMMON = new Set([
  'password', 'passwordpassword', '123456789012345', 'qwertyuiopasdfgh',
  'iloveyouiloveyou', 'letmeinletmeinletmein',
]);

// Count Unicode code points, so one emoji is one character.
export function length(password) {
  return [...password.normalize('NFC')].length;
}

// context: words such as the username or service name.
export function check(password, { mfa = false, context = [] } = {}) {
  const lower = password.normalize('NFC').toLowerCase();
  const min = mfa ? MIN_MFA : MIN_SINGLE;
  const words = context
    .map((w) => w.normalize('NFC').trim().toLowerCase())
    .filter((w) => w.length >= 3);

  const rules = [
    { id: 'length', label: `At least ${min} characters`, passed: length(password) >= min },
    { id: 'common', label: 'Not a common password', passed: !COMMON.has(lower) },
    { id: 'repeat', label: 'Not one short pattern repeated', passed: !/^(.{1,4}?)\1+$/su.test(lower) },
    // Stricter than NIST, which compares the whole password only.
    { id: 'context', label: 'No username or service name', passed: !words.some((w) => lower.includes(w)) },
  ];
  return { ok: rules.every((r) => r.passed), rules };
}
