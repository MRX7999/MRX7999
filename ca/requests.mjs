// What people write in issues, and what the desk makes of it. Everything here
// comes from strangers, so it is matched against fixed forms and never echoed.
import { createHash } from 'node:crypto';
import { OWNER } from './x509.mjs';

const SIGN = new Map([['sign me', 'en'], ['подпишите меня', 'ru']]);
const REVOKE = new Map([['revoke', 'en'], ['отозвать', 'ru']]);
const LOGIN = /^[\w-]{1,39}$/;

/** SHA-256 of the word hidden in the paper, lower case. */
const WORD = '8dd9ab98d6d60d22453608dc3035f560bceb55c38593aeafbdbc34f8a476942a';
export const digest = (s) => createHash('sha256').update(s.normalize('NFKC').toLowerCase()).digest('hex');

/**
 * Looks for the hidden word, whole or in its two halves.
 * @returns the text with the word inked over, or null
 */
export function inkOver(text, word = WORD) {
  let out = null;
  for (let rest = text.slice(0, 4000); ; out = rest) {
    const words = [...rest.matchAll(/\p{L}+/gu)].slice(0, 200);
    const hit = words.flatMap((w, i) => [[w, w], [w, words[i + 1]]]).find(([a, b]) => b && digest(a === b ? a[0] : a[0] + b[0]) === word);
    if (!hit) return out === null ? null : out + text.slice(4000);
    const [from, to] = [hit[0].index, hit[1].index + hit[1][0].length];
    rest = rest.slice(0, from) + rest.slice(from, to).replace(/\p{L}/gu, '█') + rest.slice(to);
  }
}

/** The line of the form where a guess goes, filled in. */
const guessed = (text) => /(?:hidden word|спрятанное слово)[^:\n]*:[ \t]*\S/iu.test(text);

/** Turns an issue into a request, or into null when it is not for the desk. */
export function readRequest({ number, title, body, user, pull_request }, word = WORD) {
  if (pull_request || user?.type !== 'User' || !LOGIN.test(user.login)) return null;
  if (user.login === 'ghost') return null; // the account was deleted in the meantime
  const [verb, target, extra] = title.trim().toLowerCase().split(/\s+/);
  const base = { issue: number, id: user.id, login: user.login };

  const signLang = SIGN.get([verb, target, extra].filter(Boolean).join(' '));
  if (signLang) {
    const inked = inkOver(body ?? '', word);
    return { ...base, act: 'sign', lang: signLang, star: inked !== null, wrong: inked === null && guessed(body ?? ''), inked };
  }
  const revokeLang = REVOKE.get(verb);
  if (!revokeLang || extra) return null;
  const whom = target?.replace(/^@/, '');
  if (!whom || whom === user.login.toLowerCase()) return { ...base, act: 'revoke', lang: revokeLang };
  if (!LOGIN.test(whom)) return null;
  return { ...base, act: user.login === OWNER ? 'expel' : 'refuse', whom, lang: revokeLang };
}
