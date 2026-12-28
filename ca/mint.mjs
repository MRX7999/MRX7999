// Makes a root certificate. Run by hand, once, with a directory outside the
// repository:
//
//   node ca/mint.mjs ~/.config/mrx7999-ca 24
//
// It writes one key and a number of certificates for it. They differ only in
// the serial number, which is enough to give each its own seal. Open seals.svg,
// pick one, copy it to ca/root.pem and put root.key into the CA_KEY secret.
import { generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SHEET } from '../press/inks.mjs';
import { seal } from '../press/sheet.mjs';
import { Plate } from '../press/type.mjs';
import { issueRoot, pem, plateData } from './x509.mjs';

const [dir, count = '24'] = process.argv.slice(2);
if (!dir) throw new Error('usage: node ca/mint.mjs DIRECTORY [COUNT]');
const at = (file) => join(resolve(dir), file);
if (existsSync(at('root.key'))) throw new Error(`${at('root.key')} exists, not touching it`);

const JOINED = new Date('2018-08-07T07:57:33Z'); // the day the account was opened
const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
mkdirSync(resolve(dir), { recursive: true, mode: 0o700 });
writeFileSync(at('root.key'), privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600, flag: 'wx' });

const n = Number(count);
const cols = 6;
const step = 270;
const sheet = new Plate(cols * step, Math.ceil(n / cols) * (step + 20), 'Seals to choose from');
sheet.add(`<rect width="100%" height="100%" fill="${SHEET.day.paper}"/>`);
for (let i = 0; i < n; i++) {
  const text = pem('CERTIFICATE', issueRoot(publicKey, privateKey, JOINED));
  const id = String(i + 1).padStart(2, '0');
  writeFileSync(at(`root-${id}.pem`), text);
  const [x, y] = [(i % cols) * step + step / 2, Math.floor(i / cols) * (step + 20) + step / 2 + 6];
  sheet.add(seal(sheet, plateData(text).fingerprint, x, y, 120, SHEET.day), sheet.text('bold', id, x, y + 142, 16, { anchor: 'middle' }));
}
writeFileSync(at('seals.svg'), String(sheet));
console.log(`${at('root.key')}\n${at('seals.svg')}`);
