// Everything the desk writes in words: replies, the wall, the list, the page of
// a certificate.
import { blankPath, day, numero, stampPath } from '../press/print.mjs';
import { isExpired, renewalDay } from './register.mjs';
import { OWNER, REPO } from './x509.mjs';

const SITE = `https://github.com/${REPO}`;
const RAW = `https://raw.githubusercontent.com/${REPO}`;
const WALL = 11; // stamps on the profile, next to the empty place

const picture = (dayFile, uvFile, width, alt) =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="${uvFile}"><img src="${dayFile}" width="${width}" alt="${alt}"></picture>`;

const FORM = {
  en: { title: 'sign me', body: 'Hidden word (optional): ' },
  ru: { title: 'подпишите меня', body: 'Спрятанное слово (необязательно): ' },
};
export const formUrl = (lang) => `${SITE}/issues/new?${new URLSearchParams(FORM[lang])}`;

const newestFirst = (book) => [...book.entries].sort((a, b) => b.from.localeCompare(a.from) || b.number - a.number);

/** The empty place, then the latest stamps. */
export function wall(book, lang, now) {
  const place = picture(blankPath(book.next, lang, 'day'), blankPath(book.next, lang, 'uv'), 132, `${numero(book.next)}: ${FORM[lang].title}`);
  const stamps = newestFirst(book)
    .slice(0, WALL)
    .map((e) => `<a href="issued/${e.login}">${picture(stampPath(e, 'day', now), stampPath(e, 'uv', now), 132, `${numero(e.number)} ${e.login}`)}</a>`);
  return `<p>\n${[`<a href="${formUrl(lang)}">${place}</a>`, ...stamps].join('\n')}\n</p>`;
}

/** Puts `html` between the wall markers of a README. */
export function hang(readme, html) {
  const parts = readme.split(/(<!-- \/?wall -->)/);
  if (parts.length !== 5) throw new Error('the README needs exactly one <!-- wall --> … <!-- /wall --> pair');
  parts[2] = `\n${html}\n`;
  return parts.join('');
}

/** issued/README.md */
export function list(book, now) {
  const rows = [...book.entries]
    .sort((a, b) => a.number - b.number)
    .map((e) => `| ${numero(e.number)} | [${e.login}](${e.login}) | ${day(e.from)} | ${day(e.to)}${isExpired(e, now) ? ', expired' : ''} | ${e.star ? '★' : ''} |`);
  return [
    '# Signed here',
    '',
    `Every account the [${OWNER} root](../ca) has signed and nobody has revoked. A star means the visitor found the hidden word. Revoked serials are in [crl.pem](../ca/crl.pem).`,
    '',
    '| Number | Account | Signed | Valid until | |',
    '|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}

const CARD = {
  en: {
    account: 'Account',
    key: 'Key',
    serial: 'Serial',
    valid: 'Valid',
    until: 'to',
    issue: 'Requested in',
    own: (e) => `\`${e.key}\`, listed at https://github.com/${e.login}.keys`,
    throwaway: 'made for this certificate, private half discarded',
    check: 'Check it',
    renew: (e) => `Renewal opens on ${day(renewalDay(e))}: the same issue again, the number stays.`,
  },
  ru: {
    account: 'Аккаунт',
    key: 'Ключ',
    serial: 'Серийный номер',
    valid: 'Действует',
    until: '–',
    issue: 'Запрошен в',
    own: (e) => `\`${e.key}\` из https://github.com/${e.login}.keys`,
    throwaway: 'создан для этого сертификата, закрытая половина уничтожена',
    check: 'Проверить',
    renew: (e) => `Продлить можно с ${day(renewalDay(e), 'ru')}: тот же issue ещё раз, номер останется прежним.`,
  },
};

export const checkCommands = (login) =>
  [
    '```sh',
    `base=${RAW}/main`,
    `curl -sSfO $base/ca/root.pem -O $base/ca/crl.pem -O $base/issued/${login}/cert.pem`,
    'openssl verify -crl_check -CAfile root.pem -CRLfile crl.pem cert.pem',
    '```',
  ].join('\n');

/** issued/LOGIN/README.md */
export function card(e) {
  const t = CARD[e.lang];
  return [
    `# ${numero(e.number)} · ${e.login}`,
    '',
    picture('day.svg', 'uv.svg', 846, `${numero(e.number)} ${e.login}`),
    '',
    '| | |',
    '|---|---|',
    `| ${t.account} | https://github.com/${e.login} |`,
    `| ${t.key} | ${e.key === 'throwaway' ? t.throwaway : t.own(e)} |`,
    `| ${t.serial} | \`${e.serial}\` |`,
    `| ${t.valid} | ${day(e.from, e.lang)} ${t.until} ${day(e.to, e.lang)} |`,
    `| ${t.issue} | ${SITE}/issues/${e.issue} |`,
    '',
    `${t.check}:`,
    '',
    checkCommands(e.login),
    '',
    t.renew(e),
    '',
  ].join('\n');
}

const REPLY = {
  en: {
    signed: (e) => [
      `${numero(e.number)}, valid until ${day(e.to)}. Your stamp is on [the wall](https://github.com/${OWNER}); the certificate and the commands to check it are in [issued/${e.login}](${SITE}/tree/main/issued/${e.login}).`,
      e.key === 'throwaway'
        ? 'GitHub lists no SSH key of yours that fits into a certificate, so I made one for it and discarded the private half.'
        : `It holds the \`${e.key}\` key listed at https://github.com/${e.login}.keys.`,
      `Renewal opens on ${day(renewalDay(e))}: the same issue again, the number stays. An issue titled \`revoke\` takes everything back.`,
    ],
    valid: (e) => [`${numero(e.number)} is valid until ${day(e.to)}, so there is nothing to sign yet. Renewal opens on ${day(renewalDay(e))}.`],
    star: (e) => [`That is the word. ${numero(e.number)} has a star now.`],
    signedStar: 'And that is the word, so the stamp has a star.',
    wrong: 'That is not the hidden word. A new `sign me` issue is another try.',
    revoked: (e) => [
      `${numero(e.number)} is revoked. Serial \`${e.serial}\` is on the [revocation list](${SITE}/blob/main/ca/crl.pem), and the sheet, the stamp and the certificate are deleted. Older commits still contain them.`,
    ],
    unknown: () => ['There is no certificate to revoke.'],
    refuse: () => ['You can revoke only your own certificate: the title is just `revoke`, without a name.'],
  },
  ru: {
    signed: (e) => [
      `${numero(e.number)}, действует до ${day(e.to, 'ru')}. Марка висит [на стене](${SITE}/blob/main/README.ru.md), сертификат и команды для проверки лежат в [issued/${e.login}](${SITE}/tree/main/issued/${e.login}).`,
      e.key === 'throwaway'
        ? 'Среди ваших SSH-ключей на GitHub нет подходящего для сертификата, поэтому я создал отдельный, а его закрытую половину уничтожил.'
        : `В нём ваш ключ \`${e.key}\` из https://github.com/${e.login}.keys.`,
      `Продлить можно с ${day(renewalDay(e), 'ru')}: тот же issue ещё раз, номер останется прежним. Issue с заголовком \`отозвать\` убирает всё.`,
    ],
    valid: (e) => [`${numero(e.number)} действует до ${day(e.to, 'ru')}, подписывать пока нечего. Продлить можно с ${day(renewalDay(e), 'ru')}.`],
    star: (e) => [`Слово верное. На марке ${numero(e.number)} теперь звезда.`],
    signedStar: 'И слово верное, поэтому на марке звезда.',
    wrong: 'Спрятано другое слово. Попробовать ещё раз можно в новом issue `подпишите меня`.',
    revoked: (e) => [
      `${numero(e.number)} отозван. Серийный номер \`${e.serial}\` внесён в [список отзыва](${SITE}/blob/main/ca/crl.pem), лист, марка и сертификат удалены. В старых коммитах они остались.`,
    ],
    unknown: () => ['Отзывать нечего: такого сертификата нет.'],
    refuse: () => ['Отозвать можно только свой сертификат: заголовок `отозвать`, без имени.'],
  },
};

/** The comment under an issue. Pictures point at the commit, so they never change. */
export function reply({ kind, entry }, request, sha, now) {
  const t = REPLY[request.lang];
  const at = `${RAW}/${sha}`;
  const text = t[kind](entry);
  if (request.star && kind === 'signed') text.splice(1, 0, t.signedStar);
  if (request.wrong) text.push(t.wrong);
  if (kind === 'signed') {
    const dir = `${at}/issued/${entry.login}`;
    text.unshift(`<a href="${SITE}/tree/main/issued/${entry.login}">${picture(`${dir}/day.svg`, `${dir}/uv.svg`, 846, numero(entry.number))}</a>`);
  }
  if (kind === 'star') text.push(picture(`${at}/${stampPath(entry, 'day', now)}`, `${at}/${stampPath(entry, 'uv', now)}`, 132, numero(entry.number)));
  return text.join('\n\n');
}
