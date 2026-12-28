// The registration desk. It reads the open issues, signs or revokes, prints the
// sheets, pushes, and only then replies. GitHub Actions runs it on every new
// issue and once a week; see .github/workflows/desk.yml.
//
//   node ca/desk.mjs             one round, needs CA_KEY and GITHUB_TOKEN
//   node ca/desk.mjs --reprint   redraw everything issued so far, needs neither
import { execFileSync } from 'node:child_process';
import { createPrivateKey, createPublicKey, X509Certificate } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIGHTS } from '../press/inks.mjs';
import { blankPath, blanks, coupons, HOME, LANGS, leaf, save, stampPath, stamps } from '../press/print.mjs';
import { fetchReleases, readReleases, writeReleases } from '../press/releases.mjs';
import { card, hang, list, reply, wall } from './pages.mjs';
import { enroll, prune, renewalDay, withdraw } from './register.mjs';
import { readRequest } from './requests.mjs';
import { pickKey } from './ssh.mjs';
import { issueCrl, issueLeaf, OWNER, pem, plateData, REPO } from './x509.mjs';

const DAY = 864e5;
const LIMIT = 40; // issues per round; the next round takes the rest
const README = { en: 'README.md', ru: 'README.ru.md' };

/** The files of one register, in a directory laid out like this repository. */
export function openOffice(dir) {
  const read = (path) => readFileSync(join(dir, path), 'utf8');
  const certOf = (entry) => read(`issued/${entry.login}/cert.pem`);
  const dropStamps = (entry) => {
    const folder = join(dir, 'issued', entry.login);
    if (existsSync(folder)) for (const file of readdirSync(folder)) if (file.startsWith('stamp-')) rmSync(join(folder, file));
  };
  return {
    read,
    book: () => JSON.parse(read('ca/register.json')),
    root: () => new X509Certificate(read('ca/root.pem')),

    certOf,
    /** Files of one certificate. Drawn before anything on disk is touched. */
    draw: (entry, certPem, now) => ({
      [`issued/${entry.login}/cert.pem`]: certPem,
      [`issued/${entry.login}/README.md`]: card(entry),
      ...leaf(entry, certPem),
      ...stamps(entry, certPem, now),
    }),
    put(entry, files) {
      dropStamps(entry);
      save(dir, files);
    },
    remove: (login) => rmSync(join(dir, 'issued', login), { recursive: true, force: true }),

    /** Stamps whose certificate ran out since the last round get a postmark. */
    postmark(book, now) {
      for (const entry of book.entries)
        if (!existsSync(join(dir, stampPath(entry, 'day', now)))) {
          dropStamps(entry);
          save(dir, stamps(entry, certOf(entry), now));
        }
    },

    /** The register itself and all that is derived from it. */
    close(book, now) {
      for (const lang of LANGS) {
        const folder = join(dir, 'assets', lang);
        const keep = LIGHTS.map((light) => join(dir, blankPath(book.next, lang, light)));
        if (existsSync(folder))
          for (const file of readdirSync(folder)) if (file.startsWith('next-') && !keep.includes(join(folder, file))) rmSync(join(folder, file));
        writeFileSync(join(dir, README[lang]), hang(read(README[lang]), wall(book, lang, now)));
      }
      save(dir, { ...blanks(book.next), 'issued/README.md': list(book, now), 'ca/register.json': `${JSON.stringify(book, null, 2)}\n` });
    },

    crl(book, root, key, now) {
      book.crl = { number: book.crl.number + 1, at: now.toISOString() };
      const list = issueCrl({ number: book.crl.number, revoked: book.revoked, from: now, to: new Date(+now + 30 * DAY), root, key });
      writeFileSync(join(dir, 'ca/crl.der'), list);
      writeFileSync(join(dir, 'ca/crl.pem'), pem('X509 CRL', list));
    },
  };
}

/**
 * One round.
 * @param {object} o
 * @param {string} o.dir
 * @param {import('node:crypto').KeyObject} o.key    the root's private key
 * @param {(method: string, path: string, body?: object) => Promise<any>} o.github
 * @param {(message: string) => string} o.publish    commits, pushes, returns the commit
 * @param {boolean} o.weekly                         also refresh releases, postmarks and the CRL
 * @param {string} [o.word]                          SHA-256 of the hidden word, the tests use their own
 * @returns {Promise<{served: number, failed: number}>}
 */
export async function round({ dir, key, github, publish, weekly, word, now = new Date(Math.floor(Date.now() / 1000) * 1000) }) {
  const office = openOffice(dir);
  const root = office.root();
  if (!createPublicKey(key).equals(root.publicKey)) throw new Error('CA_KEY does not belong to ca/root.pem');

  let book = office.book();
  const answers = [];
  const notes = [];
  let failed = 0;
  let voided = false;

  const requests = [];
  // The README tells people to check the owner's certificate, so it must not run out.
  const own = weekly && book.entries.find((e) => e.login === OWNER);
  if (own && now >= renewalDay(own)) requests.push({ ...own, act: 'sign', star: false, renew: true });
  for (let page = 1; page <= 10; page++) {
    const issues = await github('GET', `/repos/${REPO}/issues?state=open&sort=created&direction=asc&per_page=100&page=${page}`);
    for (const issue of issues) {
      const request = readRequest(issue, word);
      if (request) requests.push(request);
    }
    if (issues.length < 100) break;
  }

  for (const request of requests.slice(0, LIMIT)) {
    try {
      const draft = structuredClone(book);
      let outcome;
      if (request.act === 'sign') {
        const keys = await github('GET', `/users/${request.login}/keys?per_page=100`);
        outcome = enroll(draft, request, now, ({ login, from, to }) => {
          const { publicKey, kind } = pickKey(keys.map((k) => k.key));
          const text = pem('CERTIFICATE', issueLeaf({ login, publicKey, from, to, root, key }));
          return { pem: text, key: kind, serial: plateData(text).serial };
        });
      } else if (request.act === 'revoke') outcome = withdraw(draft, (e) => e.id === request.id, 'cessationOfOperation', now);
      else if (request.act === 'expel') outcome = withdraw(draft, (e) => e.login.toLowerCase() === request.whom, 'privilegeWithdrawn', now);
      else outcome = { kind: 'refuse' };

      const { kind, entry, gone = [], print } = outcome;
      const files = print && office.draw(entry, outcome.pem ?? office.certOf(entry), now);
      gone.forEach(office.remove);
      if (files) office.put(entry, files);
      if (gone.length) voided = true;
      if (print || gone.length) notes.push(`${kind === 'revoked' ? 'revoke' : 'sign'} № ${entry.number}`);
      book = draft;
      answers.push([request, outcome]);
    } catch (error) {
      failed++;
      console.error(`issue ${request.issue}: ${error.message}`);
    }
  }

  if (weekly) {
    try {
      const releases = await fetchReleases((path) => github('GET', path));
      const known = readReleases(dir);
      for (const [slug, { version, commit }] of Object.entries(releases)) if (known[slug]?.commit !== commit) notes.push(`${slug} ${version}`);
      writeReleases(releases, dir);
      save(dir, coupons(releases));
    } catch (error) {
      failed++;
      console.error(`releases: ${error.message}`);
    }
    office.postmark(book, now);
  }
  prune(book, now);
  if (voided || weekly) {
    office.crl(book, root, key, now);
    notes.push(`revocation list ${book.crl.number}`);
  }

  if (notes.length) office.close(book, now);
  const sha = publish(notes.length ? `Desk: ${notes.join(', ')}` : null);

  for (const [request, outcome] of answers) {
    if (request.renew) continue; // nobody asked
    const at = `/repos/${REPO}/issues/${request.issue}`;
    try {
      await github('POST', `${at}/comments`, { body: reply(outcome, request, sha, now) });
      await github('PATCH', at, { state: 'closed', state_reason: 'completed', ...(request.inked ? { body: request.inked } : {}) });
    } catch (error) {
      failed++;
      console.error(`issue ${request.issue}: ${error.message}`);
    }
  }
  return { served: answers.length, failed };
}

/** Draws every sheet, stamp and page again, for when the design changes. */
export function reprint(dir, now = new Date()) {
  const office = openOffice(dir);
  const book = office.book();
  for (const entry of book.entries) office.put(entry, office.draw(entry, office.certOf(entry), now));
  office.close(book, now);
  return book.entries.length;
}

// ---- running for real --------------------------------------------------------

class Behind extends Error {}

const git = (...args) => execFileSync('git', args, { cwd: HOME, encoding: 'utf8' }).trim();

function publish(message) {
  if (message) {
    git('add', '-A', '--', 'issued', 'assets', 'ca', 'press/releases.json', ...Object.values(README));
    git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'commit', '-m', message);
    try {
      git('push', 'origin', 'HEAD:main');
    } catch (error) {
      throw new Behind(error.message);
    }
  }
  return git('rev-parse', 'HEAD');
}

async function main() {
  if (process.argv[2] === '--reprint') return console.log(`${reprint(HOME)} certificates redrawn`);

  const { CA_KEY, GITHUB_TOKEN, GITHUB_EVENT_NAME } = process.env;
  if (!CA_KEY || !GITHUB_TOKEN) throw new Error('CA_KEY and GITHUB_TOKEN must be set');
  const key = createPrivateKey(CA_KEY);
  delete process.env.CA_KEY; // git has no business seeing it

  const github = async (method, path, body) => {
    const res = await fetch(`https://api.github.com${path}`, {
      method,
      headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${GITHUB_TOKEN}`, 'x-github-api-version': '2022-11-28' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`${method} ${path}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    return res.json();
  };

  let weekly = GITHUB_EVENT_NAME !== 'issues';
  for (let rounds = 0, lost = 0; rounds < 20; rounds++) {
    try {
      const { served, failed } = await round({ dir: HOME, key, github, publish, weekly });
      console.log(`${served} issues served, ${failed} failures`);
      if (failed) process.exitCode = 1;
      weekly = false;
      if (served < LIMIT) return;
    } catch (error) {
      // Somebody pushed in between: throw this round away and start from their commit.
      if (!(error instanceof Behind) || ++lost > 3) throw error;
      git('fetch', 'origin', 'main');
      git('reset', '--hard', 'origin/main');
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
