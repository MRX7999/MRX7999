// Small print jobs: the coupon that opens a project, and the stamp a visitor
// gets on the wall.
import { FIBRES, SERIES, SERIES_KEYS, SHEET } from './inks.mjs';
import { GRID, ground, perforated, rosette, stream } from './lines.mjs';
import { capHeight, fit, halves, Plate, r2, wrap } from './type.mjs';

const roseAt = (seed, x, y, R, ink, { pitch = 1.35, width = 0.42 } = {}) =>
  `<path class="rose" transform="translate(${r2(x)} ${r2(y)})scale(${GRID})" d="${rosette(seed, 0, 0, R, pitch).bands.flat().join('')}" fill="none" stroke="${ink}" stroke-width="${r2(width / GRID)}"/>`;

/**
 * A coupon strip. The rosette is cut from the commit of the latest release, so
 * it changes when the project ships.
 * @param {object} o
 * @param {'day'|'uv'} o.light
 * @param {boolean} [o.compact]
 * @param {string} o.ink   key of SERIES
 * @param {string} o.name, o.line, o.version, o.date, o.lang
 * @param {Buffer} o.seed
 */
export function coupon(o) {
  const c = SHEET[o.light];
  const uv = o.light === 'uv';
  const ink = SERIES[o.ink][o.light];
  const small = Boolean(o.compact);
  const stub = small ? 58 : 78;
  const x = stub + (small ? 18 : 22);
  const W = small ? 330 : 800;
  const text = small ? wrap('italic', o.line, 15, W - x - 14) : [o.line];
  const H = small ? 64 + text.length * 18.5 : 74;
  const p = new Plate(W, H, `${o.name}. ${o.line}. ${o.version}, ${o.date}`);
  const say = (face, str, px, py, size, fill, extra = {}) => p.add(p.text(face, str, px, py, size, { attrs: `fill="${fill}"`, ...extra }));
  p.defs.push(`<clipPath id="c"><path d="${perforated(0, 0, W, H, 2.2, 8, 'lr')}"/></clipPath>`);
  p.add(
    `<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="${c.paper}"/>`,
    `<path d="${ground({ x: 0, y: 1, w: W, h: H, gap: 2.9, wave: 1.1, period: 52 }).join('')}" fill="none" stroke="${ink}" stroke-width=".5" opacity="${uv ? 0.2 : 0.3}"/>`,
    `<rect width="${stub}" height="${H}" fill="${uv ? c.band : ink}"/>`,
    roseAt(o.seed, stub / 2 + 1, H / 2, small ? 24 : 32, uv ? ink : c.paper),
    '</g>',
    `<path d="M${stub + 4} 5V${H - 5}" stroke="${ink}" stroke-width="1.3" stroke-dasharray="0 4.2" stroke-linecap="round"/>`,
    `<path d="M${stub + 9} 4.5H${W - 6}V${H - 4.5}H${stub + 9}z" fill="none" stroke="${ink}" stroke-width=".7" opacity="${uv ? 0.55 : 0.8}"/>`,
  );
  if (small) {
    say('title', o.name, x, 29, fit('title', o.name, W - x - 14, 17), ink);
    text.forEach((line, i) => say('italic', line, x, 49 + i * 18.5, 15, c.text));
    say('mono', o.version, x, H - 14, 10, c.red);
    say('mono', o.date, W - 15, H - 14, 9.4, c.faint, { anchor: 'end' });
  } else {
    const right = W - 22;
    say('title', o.name, x, 33, 18.5, ink);
    say('italic', o.line, x, 56, fit('italic', o.line, right - x - 112, 16.5), c.text);
    say('mono', o.version, right, 25, 12.5, c.red, { anchor: 'end' });
    say('mono', o.date, right, 41, 9.5, c.faint, { anchor: 'end' });
    say('mono', o.lang, right, 56, 9.5, c.faint, { anchor: 'end' });
  }
  return p;
}

const STAMP = [132, 168];

/** The colour is chosen by the fingerprint too. */
export const inkOf = (seed) => SERIES_KEYS[seed[31] % SERIES_KEYS.length];

/**
 * A stamp for the wall.
 * @param {object} o
 * @param {'day'|'uv'} o.light
 * @param {string} o.name, o.number, o.until
 * @param {Buffer} o.seed         certificate fingerprint
 * @param {boolean} [o.expired]   cancelled with a postmark
 * @param {boolean} [o.star]      the visitor found the word
 */
export function stamp(o) {
  const c = SHEET[o.light];
  const uv = o.light === 'uv';
  const ink = SERIES[inkOf(o.seed)][o.light];
  const [W, H] = STAMP;
  const p = new Plate(W, H, `${o.number} ${o.name}, ${o.until}`);
  const mid = W / 2;
  p.defs.push(`<clipPath id="i"><rect x="9" y="9" width="${W - 18}" height="${H - 18}"/></clipPath>`);
  p.add(
    `<path d="${perforated(1, 1, W - 2, H - 2, 2.6, 8.2)}" fill="${c.paper}" stroke="${c.edge}" stroke-width=".7"/>`,
    `<path clip-path="url(#i)" d="${ground({ x: 9, y: 10, w: W - 18, h: H - 20, gap: 2.8, wave: 1, period: 38 }).join('')}" fill="none" stroke="${ink}" stroke-width=".5" opacity="${uv ? 0.22 : 0.32}"/>`,
    `<rect x="9" y="9" width="${W - 18}" height="${H - 18}" fill="none" stroke="${ink}" stroke-width=".9"/>`,
    `<circle cx="${mid}" cy="64" r="47" fill="${c.paper}"/>`,
    roseAt(o.seed, mid, 64, 47, ink),
  );
  const names = fit('bold', o.name, W - 28, 15.5) < 10.5 ? halves(o.name) : [o.name];
  const size = Math.min(names.length > 1 ? 11 : 15.5, ...names.map((n) => fit('bold', n, W - 26, 15.5)));
  p.add(
    `<rect x="9.5" y="117" width="${W - 19}" height="${H - 126.5}" fill="${c.paper}"/>`,
    `<path d="M9 117H${W - 9}" stroke="${ink}" stroke-width=".7"/>`,
    ...names.map((n, i) => p.text('bold', n, mid, (names.length > 1 ? 125.5 + i * 11 : 130) + capHeight('bold', size) / 2, size, { anchor: 'middle', attrs: `fill="${c.text}"` })),
    p.text('bold', o.number, 16, H - 16, 10.5, { attrs: `fill="${c.red}"` }),
    p.text('mono', o.until, W - 16, H - 16, fit('mono', o.until, 66, 8), { anchor: 'end', attrs: `fill="${c.faint}"` }),
  );
  if (o.star) {
    const pts = Array.from({ length: 16 }, (_, i) => {
      const r = i % 2 ? 4.2 : 9;
      const a = (i * Math.PI) / 8 - Math.PI / 2;
      return `${r2(W - 21 + r * Math.cos(a))} ${r2(21 + r * Math.sin(a))}`;
    });
    p.add(`<path d="M${pts.join('L')}z" fill="${uv ? FIBRES[2] : c.red}" stroke="${c.paper}" stroke-width="1.6" paint-order="stroke"/>`);
  }
  if (o.expired) {
    const s = stream(Buffer.from([...o.seed].reverse()));
    const tilt = r2(s.range(-16, -6));
    const waves = Array.from({ length: 6 }, (_, i) => `M-30 ${46 + i * 9}${'q8 -5 16 0t16 0'.repeat(7)}`).join('');
    p.add(`<g transform="rotate(${tilt} ${mid} 70)" fill="none" stroke="${uv ? c.ink : '#2b2f33'}" stroke-width="1.5" opacity=".8" clip-path="url(#i)"><path d="${waves}"/></g>`);
  }
  return p;
}

/** The empty place on the wall. */
export function blank(o) {
  const c = SHEET[o.light];
  const [W, H] = STAMP;
  const p = new Plate(W, H, `${o.number}. ${o.lines.join(' ')}`);
  const mid = W / 2;
  p.add(
    `<path d="${perforated(1, 1, W - 2, H - 2, 2.6, 8.2)}" fill="none" stroke="${c.faint}" stroke-width=".9" stroke-dasharray="3 2.4"/>`,
    `<circle cx="${mid}" cy="64" r="44" fill="none" stroke="${c.faint}" stroke-width=".8" stroke-dasharray="1.5 3"/>`,
    `<path d="M${mid - 9} 64h18M${mid} 55v18" stroke="${c.red}" stroke-width="1.6"/>`,
  );
  o.lines.forEach((line, i) => p.add(p.text('italic', line, mid, 130 + i * 16, fit('italic', line, W - 24, 15), { anchor: 'middle', attrs: `fill="${c.text}"` })));
  p.add(p.text('bold', o.number, mid, H - 16, 10.5, { anchor: 'middle', attrs: `fill="${c.red}"` }));
  return p;
}

