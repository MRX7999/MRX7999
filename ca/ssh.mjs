// SSH public keys, as GitHub lists them, turned into keys a certificate can hold.
import { createPublicKey, generateKeyPairSync } from 'node:crypto';

const url64 = (buf) => buf.toString('base64url');
const unsigned = (buf) => (buf[0] === 0 ? buf.subarray(1) : buf);

const point = (crv, size) => (field) => {
  field(); // curve name, already known from the key type
  const q = field();
  if (q[0] !== 4 || q.length !== 1 + 2 * size) throw new Error('unexpected point encoding');
  return { kty: 'EC', crv, x: url64(q.subarray(1, 1 + size)), y: url64(q.subarray(1 + size)) };
};

// In order of preference. Hardware-backed "sk-" keys are left out: they sign a
// wrapped message, so nothing outside SSH could check them.
const READERS = {
  'ssh-ed25519': (field) => ({ kty: 'OKP', crv: 'Ed25519', x: url64(field()) }),
  'ecdsa-sha2-nistp256': point('P-256', 32),
  'ecdsa-sha2-nistp384': point('P-384', 48),
  'ecdsa-sha2-nistp521': point('P-521', 66),
  'ssh-rsa': (field) => {
    const e = field();
    const n = unsigned(field());
    if (n.length < 256 || n.length > 1024) throw new Error('RSA size out of range');
    return { kty: 'RSA', e: url64(unsigned(e)), n: url64(n) };
  },
};

export function readKey(line) {
  const [type, body] = line.trim().split(/\s+/);
  if (!READERS[type] || !body) throw new Error(`unsupported key type ${type}`);
  const buf = Buffer.from(body, 'base64');
  let at = 0;
  const field = () => {
    const size = buf.readUInt32BE(at);
    const value = buf.subarray(at + 4, at + 4 + size);
    if (value.length !== size) throw new Error('truncated key');
    at += 4 + size;
    return value;
  };
  if (field().toString() !== type) throw new Error('key type does not match the key');
  return createPublicKey({ key: READERS[type](field), format: 'jwk' });
}

/** The best usable key of an account, or a fresh one whose private half is dropped. */
export function pickKey(lines) {
  for (const type of Object.keys(READERS))
    for (const line of lines.filter((l) => l.startsWith(`${type} `)))
      try {
        return { publicKey: readKey(line), kind: type };
      } catch {
        // a malformed or undersized key: try the next one
      }
  return { publicKey: generateKeyPairSync('ec', { namedCurve: 'P-256' }).publicKey, kind: 'throwaway' };
}
