// node --test ca/desk.test.mjs
// Needs an openssl binary; OPENSSL=/usr/bin/openssl picks another one.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createPublicKey, generateKeyPairSync, X509Certificate } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, beforeEach, test } from 'node:test';
import { works } from '../press/print.mjs';
import { round, reprint } from './desk.mjs';
import { digest, inkOver, readRequest } from './requests.mjs';
import { issueRoot, pem } from './x509.mjs';

const OPENSSL = process.env.OPENSSL ?? 'openssl';
const DAY = 864e5;
const WORD = digest('opensesame'); // the real one is hidden in the paper, go and look
const START = new Date('2026-12-28T10:00:00Z');
const ED25519 = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl';

const { publicKey, privateKey: key } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const rootPem = pem('CERTIFICATE', issueRoot(publicKey, key, new Date('2018-08-07T07:57:33Z')));
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

let office;

/** A bare repository on disk and a GitHub that remembers what it was told. */
function open() {
  const dir = mkdtempSync(join(tmpdir(), 'desk-'));
  made.push(dir);
  for (const sub of ['ca', 'press', 'issued']) mkdirSync(join(dir, sub));
  writeFileSync(join(dir, 'ca/root.pem'), rootPem);
  writeFileSync(join(dir, 'ca/register.json'), JSON.stringify({ next: 1, crl: { number: 0, at: null }, entries: [], revoked: [] }));
  writeFileSync(join(dir, 'press/releases.json'), '{}');
  for (const file of ['README.md', 'README.ru.md']) writeFileSync(join(dir, file), 'top\n<!-- wall -->\n<!-- /wall -->\nbottom $& $1\n');
  const issues = [];
  const keys = {};
  const comments = {};
  const published = [];
  const broken = new Set();
  const github = async (method, path, body) => {
    if (broken.has(`${method} ${path}`)) throw new Error('HTTP 502');
    const part = path.split(/[/?]/);
    if (part[1] === 'users') return (keys[part[2]] ?? []).map((k) => ({ key: k }));
    if (path.includes('/releases/latest')) return { tag_name: 'v9.0', published_at: START.toISOString() };
    if (path.includes('/commits/')) return { sha: 'ab'.repeat(20) };
    if (method === 'GET') return issues.filter((i) => i.state === 'open');
    const issue = issues.find((i) => i.number === Number(part[5]));
    if (method === 'POST') return (comments[issue.number] ??= []).push(body.body);
    return Object.assign(issue, body);
  };
  const ask = (login, title, { id = login.length * 1000 + login.charCodeAt(0), body = '', type = 'User' } = {}) => {
    issues.push({ number: issues.length + 1, title, body, state: 'open', user: { login, id, type } });
    return issues.length;
  };
  const read = (path) => readFileSync(join(dir, path), 'utf8');
  return {
    dir, issues, keys, comments, published, broken, ask, read,
    book: () => JSON.parse(read('ca/register.json')),
    files: (login) => (existsSync(join(dir, 'issued', login)) ? readdirSync(join(dir, 'issued', login)).sort() : null),
    run: (days = 0, weekly = false) =>
      round({ dir, key, github, weekly, word: WORD, now: new Date(+START + days * DAY), publish: (message) => (published.push(message), 'c0ffee') }),
    /** openssl verify, with the clock at `days`. */
    verify(cert, days = 0) {
      const file = join(dir, 'check.pem');
      writeFileSync(file, cert);
      const crl = ['-crl_check', '-CRLfile', join(dir, 'ca/crl.pem')];
      const { stdout, stderr } = spawnSync(OPENSSL, ['verify', '-attime', String((+START + days * DAY) / 1000), ...crl, '-CAfile', join(dir, 'ca/root.pem'), file], { encoding: 'utf8' });
      return stdout + stderr;
    },
  };
}
beforeEach(() => (office = open()));

test('signs an account, hangs the stamp, replies and closes', async () => {
  office.keys.octocat = [ED25519];
  const n = office.ask('octocat', '  Sign   ME ');
  await office.run(0, true);
  const cert = office.read('issued/octocat/cert.pem');
  assert.match(office.verify(cert), /: OK/);
  const x = new X509Certificate(cert);
  assert.equal(x.subject, 'UID=octocat');
  assert.equal(x.subjectAltName, 'URI:https://github.com/octocat');
  assert.equal(x.publicKey.asymmetricKeyType, 'ed25519');
  assert.equal(x.publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('base64'), Buffer.from(ED25519.split(' ')[1], 'base64').subarray(-32).toString('base64'));
  assert.ok(new X509Certificate(rootPem).publicKey.equals(createPublicKey(key)) && x.verify(publicKey));

  assert.deepEqual(office.files('octocat').map((f) => f.replace(/[0-9a-f]{8}/, 'SERIAL')), ['README.md', 'cert.pem', 'day.svg', 'stamp-SERIAL-day.svg', 'stamp-SERIAL-uv.svg', 'uv.svg']);
  for (const file of ['README.md', 'README.ru.md']) {
    const text = office.read(file);
    assert.match(text, /issued\/octocat\/stamp-/);
    assert.match(text, /next-0002-day\.svg/);
    assert.ok(text.startsWith('top\n') && text.endsWith('\nbottom $& $1\n'));
    for (const [, path] of text.matchAll(/(?:src|srcset)="([^"]+)"/g)) assert.ok(existsSync(join(office.dir, path)), path);
  }
  assert.match(office.comments[n][0], /raw\.githubusercontent\.com\/MRX7999\/MRX7999\/c0ffee\/issued\/octocat\/uv\.svg/);
  assert.match(office.comments[n][0], /№ 0001, valid until 13 Feb 2027/);
  assert.equal(office.issues[0].state, 'closed');
  assert.deepEqual(Object.keys(JSON.parse(office.read('press/releases.json'))), works.map((w) => w.slug));
});

test('an account without a usable key gets a throwaway one', async () => {
  office.keys.ada = ['sk-ssh-ed25519@openssh.com AAAAGnNrLXNzaC1lZDI1NTE5QG9wZW5zc2guY29tAAAAIA==', 'ssh-ed25519 broken', 'ssh-dss AAAAB3NzaC1kc3M='];
  const n = office.ask('ada', 'подпишите меня');
  await office.run(0, true);
  assert.match(office.verify(office.read('issued/ada/cert.pem')), /: OK/);
  assert.match(office.comments[n][0], /закрытую половину уничтожил/);
  assert.equal(office.book().entries[0].key, 'throwaway');
});

test('a valid certificate is not issued twice; the word earns a star', async () => {
  office.ask('octocat', 'sign me');
  await office.run(0, true);
  const [{ serial }] = office.book().entries;

  const again = office.ask('octocat', 'sign me', { body: 'Hidden word (optional): verisign' });
  await office.run(3);
  assert.equal(office.book().entries[0].serial, serial);
  assert.match(office.comments[again][0], /nothing to sign yet[\s\S]*not the hidden word/);
  assert.equal(office.published.at(-1), null);

  const right = office.ask('octocat', 'sign me', { body: 'Hidden word (optional): OpenSesame, I think' });
  await office.run(4);
  const [entry] = office.book().entries;
  assert.equal(entry.serial, serial);
  assert.equal(entry.star, true);
  assert.equal(office.files('octocat').filter((f) => f.includes('-star-')).length, 2);
  assert.equal(office.files('octocat').filter((f) => f.startsWith('stamp-')).length, 2);
  assert.match(office.comments[right][0], /That is the word/);
  assert.equal(office.issues[right - 1].body, 'Hidden word (optional): ██████████, I think');
});

test('renewal keeps the number and the star, and voids the old serial', async () => {
  office.ask('octocat', 'sign me', { body: 'open + SESAME' });
  office.ask('ada', 'sign me');
  await office.run(0, true);
  const old = office.read('issued/octocat/cert.pem');
  office.ask('octocat', 'sign me');
  await office.run(33 + 1);
  const entry = office.book().entries.find((e) => e.login === 'octocat');
  assert.deepEqual([entry.number, entry.star, office.book().next], [1, true, 3]);
  assert.match(office.verify(office.read('issued/octocat/cert.pem'), 35), /: OK/);
  assert.match(office.verify(old, 35), /revoked/);
  assert.match(office.verify(office.read('issued/ada/cert.pem'), 35), /: OK/);
});

test('revoking: your own, somebody else’s, and by the owner', async () => {
  office.ask('octocat', 'sign me');
  office.ask('ada', 'sign me');
  await office.run(0, true);
  const [octocat, ada] = ['octocat', 'ada'].map((l) => office.read(`issued/${l}/cert.pem`));

  const denied = office.ask('ada', 'revoke octocat');
  await office.run(1);
  assert.match(office.comments[denied][0], /only your own/);
  assert.match(office.verify(octocat, 1), /: OK/);

  office.ask('octocat', 'Revoke');
  await office.run(2);
  assert.equal(office.files('octocat'), null);
  assert.match(office.verify(octocat, 2), /revoked/);
  assert.doesNotMatch(office.read('README.md'), /octocat/);

  office.ask('MRX7999', 'отозвать @Ada');
  await office.run(3);
  assert.match(office.verify(ada, 3), /revoked/);
  assert.deepEqual(office.book().revoked.map((r) => r.reason), ['cessationOfOperation', 'privilegeWithdrawn']);
  assert.equal(office.book().next, 3, 'numbers are not reused');

  const none = office.ask('ada', 'revoke');
  await office.run(4);
  assert.match(office.comments[none][0], /no certificate to revoke/);
});

test('a renamed account moves, and a taken-over login does not inherit', async () => {
  office.ask('old-name', 'sign me', { id: 7 });
  await office.run(0, true);
  const first = office.read('issued/old-name/cert.pem');
  office.ask('new-name', 'sign me', { id: 7 });
  await office.run(1);
  assert.equal(office.files('old-name'), null);
  assert.equal(office.book().entries[0].number, 1);
  assert.match(office.verify(first, 1), /revoked/);

  office.ask('NEW-name', 'sign me', { id: 8 });
  await office.run(2);
  assert.deepEqual(office.book().entries.map((e) => [e.number, e.id]), [[2, 8]]);
});

test('an expired stamp is cancelled by the weekly round', async () => {
  office.ask('octocat', 'sign me');
  await office.run(0, true);
  await office.run(48, true);
  assert.equal(office.files('octocat').filter((f) => f.includes('-expired-')).length, 2);
  assert.equal(office.files('octocat').filter((f) => f.startsWith('stamp-')).length, 2);
  assert.match(office.read('README.md'), /-expired-uv\.svg/);
  assert.match(office.read('issued/README.md'), /13 Feb 2027, expired/);
});

test('the owner’s certificate renews itself, a visitor’s does not', async () => {
  office.ask('MRX7999', 'sign me');
  office.ask('ada', 'sign me');
  await office.run(0, true);
  const serials = () => office.book().entries.sort((a, b) => a.number - b.number).map((e) => e.serial);
  const [owner, ada] = serials();
  await office.run(28, true);
  assert.deepEqual(serials(), [owner, ada]);
  await office.run(35, true);
  assert.notEqual(serials()[0], owner);
  assert.equal(serials()[1], ada);
  assert.match(office.verify(office.read('issued/MRX7999/cert.pem'), 60), /: OK/);
  assert.equal(office.comments[1].length, 1, 'no reply to an issue that is long closed');
});

test('one failing request does not lose the others, and a lost reply is sent again', async () => {
  office.ask('octocat', 'sign me');
  const n = office.ask('ada', 'sign me');
  office.broken.add('GET /users/octocat/keys?per_page=100').add(`POST /repos/MRX7999/MRX7999/issues/${n}/comments`);
  assert.deepEqual(await office.run(0, true), { served: 1, failed: 2 });
  const [{ serial }] = office.book().entries;
  assert.equal(office.issues[n - 1].state, 'open');

  office.broken.clear();
  assert.deepEqual(await office.run(0), { served: 2, failed: 0 });
  assert.equal(office.book().entries.find((e) => e.login === 'ada').serial, serial);
  assert.match(office.comments[n][0], /№ 0001, valid until/);
  assert.deepEqual(office.book().entries.map((e) => e.login).sort(), ['ada', 'octocat']);
});

test('strangers cannot steer the desk with titles or names', async () => {
  const user = { login: 'mallory', id: 1, type: 'User' };
  for (const title of ['constructor', '__proto__', 'sign me; rm -rf /', 'sign me please', 'revoke ../../ca', 'revoke a b', 'toString', '$(id)', ''])
    assert.equal(readRequest({ number: 1, title, body: null, user }), null, title);
  for (const login of ['../ca', 'a/b', 'x"onload="', 'a'.repeat(40), 'dependabot[bot]', 'ghost'])
    assert.equal(readRequest({ number: 1, title: 'sign me', body: '', user: { ...user, login } }), null, login);
  assert.equal(readRequest({ number: 1, title: 'sign me', body: '', user: { ...user, type: 'Bot' } }), null);
  assert.equal(readRequest({ number: 1, title: 'sign me', body: '', user, pull_request: {} }), null);
  assert.equal(inkOver('a'.repeat(1e6)), null);

  office.ask('mallory', 'something is broken', { body: 'please look' });
  await office.run();
  assert.equal(office.issues[0].state, 'open');
  assert.deepEqual(office.comments, {});
  assert.deepEqual(office.published, [null]);
});

test('the root cannot vouch for a website', async () => {
  await office.run(0, true);
  const at = (file) => join(office.dir, file);
  const ssl = (...args) => execFileSync(OPENSSL, args, { stdio: 'pipe' });
  writeFileSync(at('ca.key'), key.export({ type: 'pkcs8', format: 'pem' }));
  writeFileSync(at('site.cnf'), 'basicConstraints=critical,CA:FALSE\nsubjectAltName=DNS:google.com\nextendedKeyUsage=serverAuth\n');
  ssl('ecparam', '-name', 'prime256v1', '-genkey', '-noout', '-out', at('site.key'));
  ssl('req', '-new', '-key', at('site.key'), '-subj', '/CN=google.com', '-out', at('site.csr'));
  ssl('x509', '-req', '-in', at('site.csr'), '-CA', at('ca/root.pem'), '-CAkey', at('ca.key'), '-set_serial', '7', '-days', '30', '-extfile', at('site.cnf'), '-out', at('site.pem'));
  const { stdout, stderr } = spawnSync(OPENSSL, ['verify', '-CAfile', at('ca/root.pem'), at('site.pem')], { encoding: 'utf8' });
  assert.match(stdout + stderr, /(excluded|permitted) subtree violation/);
});

test('a foreign key is refused, and everything can be redrawn', async () => {
  office.ask('octocat', 'sign me');
  await office.run(0, true);
  const before = office.read('issued/octocat/day.svg');
  rmSync(join(office.dir, 'issued/octocat/day.svg'));
  assert.equal(reprint(office.dir, START), 1);
  assert.equal(office.read('issued/octocat/day.svg'), before);
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  await assert.rejects(round({ dir: office.dir, key: privateKey, github: async () => [], publish: () => '', weekly: false }), /does not belong/);
});

test('the links in both READMEs open issues the desk understands', () => {
  const user = { login: 'mallory', id: 1, type: 'User' };
  for (const [file, lang] of [['README.md', 'en'], ['README.ru.md', 'ru']]) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    const forms = [...text.matchAll(/https:\/\/github\.com\/MRX7999\/MRX7999\/issues\/new\?([^)"]+)/g)].map(([, query]) => {
      const { title, body } = Object.fromEntries(new URLSearchParams(query));
      return readRequest({ number: 1, title, body, user });
    });
    assert.deepEqual([...new Set(forms.map((r) => `${r?.act} ${r?.lang} ${Boolean(r?.wrong)}`))].sort(), [`revoke ${lang} false`, `sign ${lang} false`]);
  }
});
