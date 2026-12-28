// The register: who holds which number and which serials are void. Bookkeeping
// only, no network and no files. A register looks like
//   { next, crl: { number, at }, entries: [...], revoked: [...] }
const DAY = 864e5;

export const TERM = 47; // days: the limit browsers set for site certificates from 15 March 2029
export const EARLY = 14; // renewal opens this many days before the end

export const isExpired = (entry, now) => new Date(entry.to) < now;
export const renewalDay = (entry) => new Date(Date.parse(entry.to) - EARLY * DAY);

function strike(book, entry, reason, now) {
  book.revoked.push({ serial: entry.serial, reason, at: now.toISOString(), to: entry.to });
  book.entries = book.entries.filter((e) => e !== entry);
  return entry.login;
}

/**
 * A visitor asks for a signature. One account holds one number for good; a
 * certificate that is still valid is not issued again.
 * @param {object} who  id, login, lang, issue, star; renew: true asks for a new
 *   certificate on the strength of an old issue
 * @param {(o: {login: string, from: Date, to: Date}) => {serial: string, key: string, pem: string}} certify
 */
export function enroll(book, who, now, certify) {
  const { id, login, lang, issue, star, renew } = who;
  const old = book.entries.find((e) => e.id === id);
  if (old?.issue === issue && !renew) return { kind: 'signed', entry: old }; // a run signed it and died before replying
  if (old?.login === login && now < renewalDay(old)) {
    if (!star || old.star) return { kind: 'valid', entry: old };
    old.star = true;
    return { kind: 'star', entry: old, print: true };
  }
  const gone = [];
  if (old) gone.push(strike(book, old, 'superseded', now));
  // An account can be renamed and its old login taken by somebody else.
  const namesake = book.entries.find((e) => e.login.toLowerCase() === login.toLowerCase());
  if (namesake) gone.push(strike(book, namesake, 'cessationOfOperation', now));

  const to = new Date(+now + TERM * DAY - 1000);
  const { serial, key, pem } = certify({ login, from: now, to });
  const entry = {
    number: old?.number ?? book.next++,
    id,
    login,
    lang,
    star: Boolean(star || old?.star),
    key,
    serial,
    from: now.toISOString(),
    to: to.toISOString(),
    issue,
  };
  book.entries.push(entry);
  return { kind: 'signed', entry, pem, gone, print: true };
}

/** Takes an entry out. `match` finds it: by account for visitors, by login for the owner. */
export function withdraw(book, match, reason, now) {
  const entry = book.entries.find(match);
  if (!entry) return { kind: 'unknown' };
  return { kind: 'revoked', entry, gone: [strike(book, entry, reason, now)] };
}

/** A void serial may leave the list once the certificate would have expired anyway. */
export const prune = (book, now) => {
  book.revoked = book.revoked.filter((r) => Date.parse(r.to) > now - 40 * DAY);
};
