// X.509 written out by hand: DER, certificates, revocation lists.
// Node can sign and can read certificates but cannot issue them, and calling
// openssl would mean putting the root key on the runner's disk.
import { createHash, randomBytes, sign as signBytes, X509Certificate } from 'node:crypto';

export const REPO = 'MRX7999/MRX7999';
export const OWNER = 'MRX7999';
export const CRL_URL = `https://raw.githubusercontent.com/${REPO}/main/ca/crl.der`;

// ---- DER -------------------------------------------------------------------

const der = (tag, ...parts) => {
  const body = Buffer.concat(parts);
  if (body.length < 128) return Buffer.concat([Buffer.from([tag, body.length]), body]);
  const len = [];
  for (let n = body.length; n; n = Math.floor(n / 256)) len.unshift(n % 256);
  return Buffer.concat([Buffer.from([tag, 0x80 | len.length, ...len]), body]);
};
const seq = (...parts) => der(0x30, ...parts);
const set = (...parts) => der(0x31, ...parts);
const octets = (buf) => der(0x04, buf);
const bits = (buf, unused = 0) => der(0x03, Buffer.from([unused]), buf);
const utf8 = (s) => der(0x0c, Buffer.from(s));
const TRUE = der(0x01, Buffer.from([0xff]));
const tagged = (n, ...parts) => der(0xa0 | n, ...parts);
const implicit = (n, buf) => der(0x80 | n, Buffer.from(buf));

/** Non-negative INTEGER from a number or from big-endian bytes. */
const int = (v) => {
  let b = Buffer.isBuffer(v) ? v : Buffer.from(v.toString(16).padStart(2 * Math.ceil(v.toString(16).length / 2), '0'), 'hex');
  while (b.length > 1 && b[0] === 0) b = b.subarray(1);
  return der(0x02, b[0] & 0x80 ? Buffer.concat([Buffer.from([0]), b]) : b);
};

const oid = (dotted) => {
  const [a, b, ...rest] = dotted.split('.').map(Number);
  const out = [a * 40 + b];
  for (let n of rest) {
    const group = [n & 127];
    while ((n >>= 7)) group.unshift((n & 127) | 128);
    out.push(...group);
  }
  return der(0x06, Buffer.from(out));
};

/** UTCTime until 2049, GeneralizedTime after, as RFC 5280 asks. */
const time = (date) => {
  const s = date.toISOString().replace(/[-:T]|\.\d+/g, '');
  return date.getUTCFullYear() < 2050 ? der(0x17, Buffer.from(s.slice(2))) : der(0x18, Buffer.from(s));
};

/** Direct children of a constructed DER element. */
const children = (buf) => {
  const head = (at) => {
    const n = buf[at + 1];
    if (n < 128) return [at + 2, n];
    const wide = n & 127;
    return [at + 2 + wide, buf.readUIntBE(at + 2, wide)];
  };
  const [from, size] = head(0);
  const out = [];
  for (let at = from; at < from + size; ) {
    const [start, len] = head(at);
    out.push({ tag: buf[at], whole: buf.subarray(at, start + len), body: buf.subarray(start, start + len) });
    at = start + len;
  }
  return out;
};

export const pem = (label, buf) => `-----BEGIN ${label}-----\n${buf.toString('base64').replace(/.{1,64}/g, '$&\n')}-----END ${label}-----\n`;

// ---- certificates ----------------------------------------------------------

const ECDSA_SHA256 = seq(oid('1.2.840.10045.4.3.2'));
const name = (parts) => seq(...parts.map(([type, value]) => set(seq(oid(type), utf8(value)))));
const extension = (id, critical, value) => seq(oid(id), ...(critical ? [TRUE] : []), octets(value));
const spkiOf = (key) => key.export({ type: 'spki', format: 'der' });

/** RFC 7093, method 1: the first 160 bits of SHA-256 over the public key bits. */
export const keyId = (spki) => createHash('sha256').update(children(spki)[1].body.subarray(1)).digest().subarray(0, 20);

const sealed = (tbs, key) => seq(tbs, ECDSA_SHA256, bits(signBytes('sha256', tbs, key)));

const certificate = ({ serial, issuer, subject, from, to, spki, extensions }, key) =>
  sealed(seq(tagged(0, int(2)), int(serial), ECDSA_SHA256, issuer, seq(time(from), time(to)), subject, spki, tagged(3, seq(...extensions))), key);

/** 127 random bits: always positive, always 16 bytes. */
const newSerial = () => {
  const b = randomBytes(16);
  b[0] = (b[0] & 0x7f) | 0x40;
  return b;
};

const uri = (login) => `https://github.com/${login}`;
const WHO = name([['2.5.4.3', OWNER], ['2.5.4.10', `github.com/${OWNER}`]]);

/**
 * The root. It may name accounts on github.com and nothing else: every domain,
 * address and mailbox is excluded, so a browser that was talked into trusting
 * it would still refuse a site certificate signed by it.
 */
export function issueRoot(publicKey, key, from) {
  const spki = spkiOf(publicKey);
  const constraints = seq(
    tagged(0, seq(implicit(6, 'github.com'))),
    tagged(1, seq(implicit(2, '')), seq(implicit(1, '')), seq(implicit(7, Buffer.alloc(8))), seq(implicit(7, Buffer.alloc(32)))),
  );
  return certificate(
    {
      serial: newSerial(),
      issuer: WHO,
      subject: WHO,
      from,
      to: new Date('9999-12-31T23:59:59Z'),
      spki,
      extensions: [
        extension('2.5.29.19', true, seq(TRUE, int(0))), // CA, no intermediates
        extension('2.5.29.15', true, bits(Buffer.from([0x06]), 1)), // keyCertSign, cRLSign
        extension('2.5.29.30', true, constraints),
        extension('2.5.29.14', false, octets(keyId(spki))),
        extension('2.5.29.17', false, seq(implicit(6, uri(OWNER)))),
      ],
    },
    key,
  );
}

/**
 * A visitor's certificate: this public key belongs to that GitHub account. The
 * login is a UID. As a CN it would pass for a host name, and LibreSSL, which
 * macOS ships, would reject it against the root's own constraints.
 */
export function issueLeaf({ login, publicKey, from, to, root, key }) {
  const spki = spkiOf(publicKey);
  return certificate(
    {
      serial: newSerial(),
      issuer: WHO,
      subject: name([['0.9.2342.19200300.100.1.1', login]]), // UID
      from,
      to,
      spki,
      extensions: [
        extension('2.5.29.19', true, seq()),
        extension('2.5.29.15', true, bits(Buffer.from([0x80]), 7)), // digitalSignature
        extension('2.5.29.37', false, seq(oid('1.3.6.1.5.5.7.3.2'))), // clientAuth
        extension('2.5.29.17', false, seq(implicit(6, uri(login)))),
        extension('2.5.29.31', false, seq(seq(tagged(0, tagged(0, implicit(6, CRL_URL)))))),
        extension('2.5.29.14', false, octets(keyId(spki))),
        extension('2.5.29.35', false, seq(implicit(0, keyId(spkiOf(root.publicKey))))),
      ],
    },
    key,
  );
}

export const REASONS = { superseded: 4, cessationOfOperation: 5, privilegeWithdrawn: 9 };

/** @param {{serial: string, at: string, reason: keyof REASONS}[]} revoked */
export function issueCrl({ number, revoked, from, to, root, key }) {
  const entries = revoked.map(({ serial, at, reason }) =>
    seq(int(Buffer.from(serial, 'hex')), time(new Date(at)), seq(extension('2.5.29.21', false, der(0x0a, Buffer.from([REASONS[reason]]))))),
  );
  return sealed(
    seq(
      int(1),
      ECDSA_SHA256,
      WHO,
      time(from),
      time(to),
      ...(entries.length ? [seq(...entries)] : []),
      tagged(0, seq(extension('2.5.29.35', false, seq(implicit(0, keyId(spkiOf(root.publicKey))))), extension('2.5.29.20', false, int(number)))),
    ),
    key,
  );
}

/** What the press needs from a certificate. */
export function plateData(pemText) {
  const cert = new X509Certificate(pemText);
  // SEQUENCE { r INTEGER, s INTEGER } behind the "unused bits" byte
  const [r, s] = children(children(cert.raw)[2].body.subarray(1)).map((n) => n.body);
  return {
    cert,
    serial: cert.serialNumber.padStart(32, '0'),
    fingerprint: Buffer.from(cert.fingerprint256.replaceAll(':', ''), 'hex'),
    signature: Buffer.concat([r.subarray(-32), s.subarray(-32)]),
    pem: pemText.replace(/-----[^-]+-----|\s/g, ''),
  };
}
