// Turns data into finished pictures. Every function returns {path: svg}, the
// caller decides where to put them. From the command line:
//
//   node press/print.mjs hero HALF HALF   the two halves of the hidden word
//   node press/print.mjs coupons
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { plateData } from '../ca/x509.mjs';
import { LIGHTS } from './inks.mjs';
import { sheet } from './sheet.mjs';
import { blank, coupon, stamp } from './slips.mjs';

export const HOME = fileURLToPath(new URL('../', import.meta.url));
export const LANGS = ['en', 'ru'];
export const works = JSON.parse(readFileSync(join(HOME, 'press/works.json'), 'utf8'));

const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
};
export const day = (when, lang = 'en') => {
  const d = new Date(when);
  return `${d.getUTCDate()} ${MONTHS[lang][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
export const numero = (n) => `№ ${String(n).padStart(4, '0')}`;
const pairs = (hex) => hex.match(/../g).join(' ');

export const save = (dir, files) => {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), String(content));
  }
};

const HERO = {
  en: {
    title: 'Certificate of MRX7999',
    heading: 'This certifies that',
    body: 'builds security tools, a coding agent and native Mac software, and answers for all of it with the key behind this seal.',
    kind: 'X.509 v3 · ECDSA P-256 · self-signed',
    dates: ['NOT BEFORE', 'NOT AFTER'],
    signedLabel: 'ECDSA SIGNATURE',
    sealLabel: 'SHA-256 OF THIS CERTIFICATE',
  },
  ru: {
    title: 'Сертификат MRX7999',
    heading: 'Настоящим удостоверяется, что',
    headingFace: 'bold',
    body: 'пишет инструменты безопасности, агента для кода и программы для Mac. За всё отвечает этим ключом.',
    kind: 'X.509 v3 · ECDSA P-256 · самоподписанный',
    dates: ['ДЕЙСТВУЕТ С', 'ДЕЙСТВУЕТ ДО'],
    signedLabel: 'ПОДПИСЬ ECDSA',
    sealLabel: 'SHA-256 ЭТОГО СЕРТИФИКАТА',
  },
};

const LEAF = {
  en: {
    title: (login) => `Certificate of ${login}`,
    heading: 'This certifies that',
    body: 'opened an issue here from the GitHub account of that name. The signature vouches for that and for nothing else.',
    kind: (n) => `${numero(n)} · signed by MRX7999`,
    dates: ['NOT BEFORE', 'NOT AFTER'],
    signedLabel: 'SIGNED WITH THE MRX7999 KEY',
    sealLabel: 'SHA-256 OF THIS CERTIFICATE',
  },
  ru: {
    title: (login) => `Сертификат ${login}`,
    heading: 'Настоящим удостоверяется, что',
    headingFace: 'bold',
    body: 'создал здесь issue из аккаунта GitHub с этим именем. Подпись ручается за это и больше ни за что.',
    kind: (n) => `${numero(n)} · подписал MRX7999`,
    dates: ['ДЕЙСТВУЕТ С', 'ДЕЙСТВУЕТ ДО'],
    signedLabel: 'ПОДПИСАНО КЛЮЧОМ MRX7999',
    sealLabel: 'SHA-256 ЭТОГО СЕРТИФИКАТА',
  },
};

/** The root certificate, four plates per language. */
export function hero(rootPem, words) {
  const { cert, serial, ...plate } = plateData(rootPem);
  const out = {};
  for (const lang of LANGS)
    for (const light of LIGHTS)
      for (const compact of [false, true]) {
        const { dates, ...text } = HERO[lang];
        out[`assets/${lang}/hero-${light}${compact ? '-small' : ''}.svg`] = sheet({
          ...plate,
          ...text,
          light,
          compact,
          name: 'MRX7999',
          word: words[LIGHTS.indexOf(light)],
          serial: pairs(serial),
          fields: [[dates[0], day(cert.validFrom, lang)], [dates[1], day(cert.validTo, lang)]],
        });
      }
  return out;
}

/** Project strips. `releases` is press/releases.json. */
export function coupons(releases) {
  const out = {};
  for (const lang of LANGS)
    for (const { slug, line, ...work } of works)
      for (const light of LIGHTS)
        for (const compact of [false, true]) {
          const { version, date, commit } = releases[slug];
          out[`assets/${lang}/${slug}-${light}${compact ? '-small' : ''}.svg`] = coupon({
            ...work,
            light,
            compact,
            line: line[lang],
            version,
            date: day(date, lang),
            seed: Buffer.from(commit, 'hex'),
          });
        }
  return out;
}

/** The sheet a visitor gets. */
export function leaf(entry, certPem) {
  const { serial, cert, ...plate } = plateData(certPem);
  const { title, kind, dates, ...text } = LEAF[entry.lang];
  return Object.fromEntries(
    LIGHTS.map((light) => [
      `issued/${entry.login}/${light}.svg`,
      sheet({
        ...plate,
        ...text,
        light,
        title: title(entry.login),
        kind: kind(entry.number),
        name: entry.login,
        serial: pairs(serial),
        fields: [[dates[0], day(entry.from, entry.lang)], [dates[1], day(entry.to, entry.lang)]],
      }),
    ]),
  );
}

/** File name of a stamp. It changes with the picture: GitHub caches by name. */
export const stampPath = (entry, light, now) =>
  `issued/${entry.login}/stamp-${entry.serial.slice(0, 8).toLowerCase()}${entry.star ? '-star' : ''}${new Date(entry.to) < now ? '-expired' : ''}-${light}.svg`;

export function stamps(entry, certPem, now) {
  const { fingerprint } = plateData(certPem);
  const expired = new Date(entry.to) < now;
  return Object.fromEntries(
    LIGHTS.map((light) => [
      stampPath(entry, light, now),
      stamp({ light, name: entry.login, number: numero(entry.number), until: day(entry.to), seed: fingerprint, star: entry.star, expired }),
    ]),
  );
}

const BLANK = { en: 'your seal here', ru: 'место для вас' };
export const blankPath = (number, lang, light) => `assets/${lang}/next-${String(number).padStart(4, '0')}-${light}.svg`;
export const blanks = (number) =>
  Object.fromEntries(LANGS.flatMap((lang) => LIGHTS.map((light) => [blankPath(number, lang, light), blank({ light, number: numero(number), lines: [BLANK[lang]] })])));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [job, ...words] = process.argv.slice(2);
  const read = (path) => readFileSync(join(HOME, path), 'utf8');
  const files =
    job === 'hero' && words.length === 2
      ? hero(read('ca/root.pem'), words)
      : job === 'coupons'
        ? coupons(JSON.parse(read('press/releases.json')))
        : null;
  if (!files) throw new Error('usage: node press/print.mjs hero HALF HALF | coupons');
  save(HOME, files);
  console.log(Object.keys(files).join('\n'));
}
