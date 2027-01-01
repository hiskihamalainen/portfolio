// No look-alike characters (0/O, 1/l/I).
export const ALPHABET = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789-_.!?';

export function generate(size = 20, random = (a) => crypto.getRandomValues(a)) {
  // Rejection sampling avoids modulo bias.
  const limit = 256 - (256 % ALPHABET.length);
  const byte = new Uint8Array(1);
  let out = '';
  while (out.length < size) {
    random(byte);
    if (byte[0] < limit) out += ALPHABET[byte[0] % ALPHABET.length];
  }
  return out;
}
