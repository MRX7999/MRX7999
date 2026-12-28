// The certificate sheet: the hero of the README and, with other data, the sheet
// every visitor gets.
import { FIBRES, SHEET } from './inks.mjs';
import { braidCell, GRID, ground, relief, rosette, signature, stream } from './lines.mjs';
import { capHeight, extent, fit, halves, measure, Plate, r2, wrap } from './type.mjs';

const hex = (buf) => [...buf].map((b) => b.toString(16).padStart(2, '0').toUpperCase());

/** Banknote lettering: outlined face, ruled shading inside, hatched block shadow. */
function engraved(p, str, x, y, size, c, uv, id = '') {
  const tracking = 0.012;
  const cap = capHeight('title', size);
  const w = measure('title', str, size, tracking);
  const depth = Math.max(2.2, size * 0.085);
  const unit = 1000 / size; // one pixel in the scaled glyph space
  const box = `maskUnits="userSpaceOnUse" x="${r2(x - 4)}" y="${r2(y - cap - 6)}" width="${r2(w + depth + 12)}" height="${r2(cap + depth + size * 0.3 + 10)}"`;
  const steps = Math.ceil(depth / 0.6);
  const copies = Array.from({ length: steps }, (_, i) => r2(((i + 1) * depth) / steps))
    .map((o) => `<use href="#ttl${id}" x="${o}" y="${o}"/>`)
    .join('');
  p.defs.push(
    `<g id="ttl${id}">${p.text('title', str, x, y, size, { tracking })}</g>`,
    `<mask id="blk${id}" ${box}><g fill="#fff">${copies}</g></mask>`,
    `<mask id="cut${id}" ${box}><use href="#ttl${id}" fill="#fff" stroke="#000" stroke-width="${r2(2.1 * unit)}"/></mask>`,
  );
  const low = y + size * 0.26;
  let hatch = '';
  for (let v = y - cap - 2; v < low + depth; v += 1.3) hatch += `M${r2(x - 2)} ${r2(v)}h${r2(w + depth + 6)}`;
  let shade = '';
  const rows = Math.round((low - y + cap) / 1.45);
  for (let i = 0; i <= rows; i++) {
    const v = y - cap + i * 1.45;
    const t = Math.min(1, (v - y + cap) / cap);
    shade += `<path d="M${r2(x - 2)} ${r2(v)}h${r2(w + 6)}" stroke-width="${r2(uv ? 1.05 - 0.55 * t : 0.45 + 0.75 * t)}"/>`;
  }
  return (
    `<g fill="${c.block}" stroke="${c.block}" stroke-width="${r2(unit)}">${copies}</g>` +
    `<g fill="${c.paper}">${copies}</g>` +
    `<path d="${hatch}" stroke="${c.block}" stroke-width=".62" mask="url(#blk${id})"/>` +
    `<g class="fl"><use href="#ttl${id}" fill="${c.face}" stroke="${c.glow}" stroke-width="${r2(0.85 * unit)}"/>` +
    `<g stroke="${c.glow}" mask="url(#cut${id})">${shade}</g></g>`
  );
}

function frame(p, W, H, c, { out, band, period }) {
  const mid = out + band / 2;
  const amp = band / 2 - 2.6;
  const r = band * 0.98;
  const inset = mid + r * 0.6;
  const cell = (id, o) => p.defs.push(`<path id="${id}" d="${braidCell(o)}"/>`);
  const side = (len, key) => {
    const n = Math.round(len / period);
    const step = len / n;
    cell(`w${key}`, { amp, period: step, strands: 6 });
    cell(`n${key}`, { amp: amp * 0.42, period: step / 2, strands: 3 });
    const row = (id, count, by) => Array.from({ length: count }, (_, i) => `<use href="#${id}" x="${r2(i * by)}"/>`).join('');
    p.defs.push(`<g id="${key}"><g stroke-width=".55">${row(`w${key}`, n, step)}</g><g stroke-width=".4">${row(`n${key}`, n * 2, step / 2)}</g></g>`);
  };
  side(W - 2 * inset, 'h');
  side(H - 2 * inset, 'v');
  p.add(
    `<path fill-rule="evenodd" fill="${c.band}" d="M${out} ${out}H${W - out}V${H - out}H${out}zM${out + band} ${out + band}V${H - out - band}H${W - out - band}V${out + band}z"/>`,
    `<rect x="${out - 3}" y="${out - 3}" width="${W - 2 * out + 6}" height="${H - 2 * out + 6}" fill="none" stroke="${c.band}" stroke-width=".8"/>`,
    `<rect x="${out + band + 2.6}" y="${out + band + 2.6}" width="${r2(W - 2 * (out + band + 2.6))}" height="${r2(H - 2 * (out + band + 2.6))}" fill="none" stroke="${c.band}" stroke-width=".6"/>`,
    `<g fill="none" stroke="${c.thread}" stroke-linecap="round">` +
      `<use href="#h" x="${r2(inset)}" y="${mid}"/><use href="#h" x="${r2(inset)}" y="${H - mid}"/>` +
      `<use href="#v" transform="translate(${mid} ${r2(inset)})rotate(90)"/><use href="#v" transform="translate(${W - mid} ${r2(inset)})rotate(90)"/></g>`,
  );
}

/** Corner counters, the place where a banknote prints its value. Ours is the standard. */
function counters(p, W, H, c, { out, band }, seed) {
  const mid = out + band / 2;
  const R = band * 0.98;
  p.defs.push(
    `<g id="cnr"><circle r="${r2(R * 0.99)}" fill="${c.paper}"/>` +
      `<path transform="scale(${GRID})" d="${rosette(seed, 0, 0, R, 1.5).bands[0].join('')}" fill="none" stroke="${c.ink}" stroke-width="${r2(0.42 / GRID)}"/>` +
      `<circle r="${r2(R * 0.6)}" fill="${c.paper}" stroke="${c.ink}" stroke-width=".5"/>` +
      `${p.text('bold', '509', 0, R * 0.2, R * 0.6, { anchor: 'middle', attrs: `fill="${c.ink}"` })}</g>`,
  );
  for (const [x, y] of [[mid, mid], [W - mid, mid], [mid, H - mid], [W - mid, H - mid]]) p.add(`<use href="#cnr" x="${x}" y="${y}"/>`);
}

/**
 * The round seal: rosette and fingerprint around it. `sketch` leaves a faint
 * copy underneath, so a viewer that never runs the animation still sees a seal.
 */
export function seal(p, seed, cx, cy, R, c, { sketch = 0 } = {}) {
  const { bands } = rosette(seed, 0, 0, R * 0.885, 1.7);
  const rr = R * 0.926;
  const at = `transform="translate(${cx} ${cy})scale(${GRID})" fill="none" stroke-width="${r2(0.52 / GRID)}"`;
  const rings = (paint) => bands.map((b, i) => paint(b.join(''), i)).join('');
  if (sketch) p.defs.push(rings((d, i) => `<path id="k${i}" d="${d}" stroke="${c.seal[i]}"/>`));
  return (
    `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${c.paper}" stroke="${c.ink}" stroke-width="1"/>` +
    p.ring('mono', `${hex(seed).join(':')} `, cx, cy, rr, (2 * Math.PI * rr) / 96 / 0.62, { attrs: `fill="${c.ink}"` }) +
    (sketch ? `<g ${at} opacity="${sketch}">${rings((_, i) => `<use href="#k${i}"/>`)}</g>` : '') +
    `<g class="fl" ${at}>${rings((d, i) => (sketch ? `<use class="s${i}" href="#k${i}"/>` : `<path d="${d}" stroke="${c.seal[i]}"/>`))}</g>`
  );
}

/** Short coloured threads. `quiet` lists the text blocks they keep out of. */
function fibres(W, H, seed, inset, quiet) {
  const s = stream(Buffer.concat([seed, Buffer.from('fibres')]));
  const out = FIBRES.map(() => '');
  const n = Math.round((W * H) / 3600);
  for (let i = 0; i < n; i++) {
    const [x, y] = [s.range(inset, W - inset), s.range(inset, H - inset)];
    const [a, l, b] = [s.range(0, Math.PI * 2), s.range(4, 11), s.range(-0.9, 0.9)];
    if (quiet.some(([l0, t0, r0, b0]) => x > l0 - 11 && x < r0 + 11 && y > t0 - 11 && y < b0 + 11)) continue;
    const q = [x + (Math.cos(a + b) * l) / 2, y + (Math.sin(a + b) * l) / 2, x + Math.cos(a) * l, y + Math.sin(a) * l];
    out[i % 3] += `M${r2(x)} ${r2(y)}Q${q.map(r2).join(' ')}`;
  }
  return `<g class="fl" fill="none" stroke-width=".8" stroke-linecap="round" opacity=".8">${out.map((d, i) => `<path d="${d}" stroke="${FIBRES[i]}"/>`).join('')}</g>`;
}

// Daylight: the seal is cut in front of you, then its rings settle.
// Lamp: the tube catches, dips once and stays on. Nothing loops.
const SETTLE =
  '@keyframes a{from{transform:rotate(-26deg)}}@keyframes b{from{transform:rotate(34deg)}}';
const MOTION = {
  day:
    `${SETTLE}@keyframes cut{from{stroke-dasharray:0 90000}to{stroke-dasharray:90000 0}}` +
    '.s0{animation:cut 4s ease-in both,a 6s cubic-bezier(.1,.6,.2,1) both}.s1{animation:cut 4.8s ease-in both}.s2{animation:cut 3s ease-in both,b 6s cubic-bezier(.1,.6,.2,1) both}',
  uv:
    `${SETTLE}@keyframes lamp{0%{opacity:.3}22%{opacity:.85}38%{opacity:.45}100%{opacity:1}}` +
    '.fl{animation:lamp 1.8s ease-out both}.s0{animation:a 6s cubic-bezier(.1,.6,.2,1) both}.s2{animation:b 6s cubic-bezier(.1,.6,.2,1) both}',
};

// Three layouts. HERO leaves a clear strip for the hidden word, LEAF has no word.
const WIDE = { W: 846, F: { out: 13, band: 24, period: 26 }, L: 66, col: 490, pitch: 3.3, top: 78, lead: 46, head: 33, name: { w: 478, max: 62 }, nameGap: 22, bodyGap: 37, body: 17.5 };
const HERO = {
  ...WIDE,
  H: 480,
  S: { x: 677, y: 236, r: 116 },
  word: { x: 60, w: 484, y: 313, max: 138 },
  quiet: [[60, 60, 552, 252], [60, 386, 520, 432], [560, 66, 784, 82], [594, 360, 760, 374]],
  fields: { at: [66, 396], step: [126, 0] },
  sign: { x: 320, y: 406, w: 194 },
};
const LEAF = {
  ...WIDE,
  H: 408,
  S: { x: 682, y: 207, r: 108 },
  quiet: [[60, 60, 556, 278], [60, 312, 520, 360], [560, 66, 784, 82], [604, 322, 760, 338]],
  fields: { at: [66, 322], step: [126, 0] },
  sign: { x: 320, y: 332, w: 194 },
};
const PHONE = {
  W: 420,
  H: 648,
  F: { out: 10, band: 18, period: 20 },
  L: 46,
  col: 330,
  pitch: 3.02,
  top: 66,
  lead: 42,
  head: 31,
  name: { w: 326, max: 52 },
  nameGap: 20,
  bodyGap: 34,
  body: 17.5,
  S: { x: 292, y: 490, r: 88 },
  word: { x: 38, w: 344, y: 336, max: 122 },
  quiet: [[40, 50, 384, 240], [40, 430, 190, 602], [212, 584, 372, 602]],
  fields: { at: [46, 440], step: [0, 46] },
  sign: { x: 46, y: 572, w: 140 },
};

/**
 * @param {object} o
 * @param {'day'|'uv'} o.light
 * @param {boolean} [o.compact]  phone layout, always with a word
 * @param {string} [o.word]      word hidden in the ground; without it the ground is plain
 * @param {string} o.title       accessible title
 * @param {string} o.heading     line above the name, in `o.headingFace`
 * @param {string} o.name        subject, set as the engraved title
 * @param {string} o.body        what is certified
 * @param {string} o.serial      serial number, spaced hex
 * @param {string} o.kind        top right note
 * @param {string} o.pem         base64 body of the certificate, printed as microtype
 * @param {[string,string][]} o.fields
 * @param {string} o.signedLabel, o.sealLabel
 * @param {Buffer} o.fingerprint, o.signature
 */
export function sheet(o) {
  const uv = o.light === 'uv';
  const c = SHEET[o.light];
  const small = Boolean(o.compact);
  const g = small ? PHONE : o.word ? HERO : LEAF;
  const { W, H, F, S, L, col } = g;
  const p = new Plate(W, H, o.title);
  const field = F.out + F.band + 2.6;
  const box = { x: field, y: field, w: W - 2 * field, h: H - 2 * field };
  const say = (face, str, x, y, size, fill, extra = {}) => p.add(p.text(face, str, x, y, size, { attrs: `fill="${fill}"`, ...extra }));

  p.css.push(`@media(prefers-reduced-motion:no-preference){${MOTION[o.light]}}`);
  p.defs.push(
    `<linearGradient id="iris" gradientUnits="userSpaceOnUse" x1="${field}" y1="0" x2="${W - field}" y2="${small ? H : H / 3}">${c.iris.map((k, i) => `<stop offset="${i / 2}" stop-color="${k}"/>`).join('')}</linearGradient>`,
    `<clipPath id="fld"><rect x="${field}" y="${field}" width="${box.w}" height="${box.h}"/></clipPath>`,
  );
  p.add(`<rect width="${W}" height="${H}" fill="${c.paper}"/>`, `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" fill="none" stroke="${c.edge}"/>`);

  const lines = { gap: 3.1, wave: 1.1, period: 60 };
  const tint = `fill="none" stroke="url(#iris)" stroke-width="${uv ? 0.75 : 0.6}" opacity="${uv ? 1 : 0.66}"`;
  if (o.word) {
    const size = fit('bold', o.word, g.word.w, g.word.max);
    const { all, lit } = relief({
      ...box,
      ...lines,
      word: o.word,
      face: 'bold',
      size,
      at: [g.word.x + (g.word.w - measure('bold', o.word, size)) / 2, g.word.y + capHeight('bold', size) / 2],
      lift: 7,
      blur: 2.6,
    });
    p.add(`<g clip-path="url(#fld)"><path d="${all.join('')}" ${tint}/>`);
    if (uv) p.add(`<path class="fl" d="${lit.join('')}" fill="none" stroke="#8ccb45" stroke-width=".75" opacity=".72"/>`);
    p.add('</g>');
  } else {
    p.add(`<path clip-path="url(#fld)" d="${ground({ ...box, ...lines }).join('')}" ${tint}/>`);
  }
  if (uv) p.add(fibres(W, H, o.fingerprint, field + 6, g.quiet));
  frame(p, W, H, c, F);
  counters(p, W, H, c, F, o.fingerprint);

  // microprint: the certificate itself, in base64, around the field
  const m = field + 4.2;
  p.add(
    p.micro(
      'mono',
      o.pem,
      [
        [m + 14, m + 1.6, W - m - 14, m + 1.6],
        [W - m - 1.6, m + 14, W - m - 1.6, H - m - 14],
        [W - m - 14, H - m - 1.6, m + 14, H - m - 1.6],
        [m + 1.6, H - m - 14, m + 1.6, m + 14],
      ],
      g.pitch / 0.62,
      g.pitch,
      `fill="${c.faint}"`,
    ),
  );

  let y = g.top;
  const serialSize = fit('mono', o.serial, small ? col - 20 : 330, 11.5, 0.02);
  p.add('<g class="fl">');
  say('bold', '№', L, y, serialSize * 1.3, c.red);
  say('mono', o.serial, L + serialSize * 1.95, y, serialSize, c.red, { tracking: 0.02 });
  p.add('</g>');
  if (!small) say('mono', o.kind, W - L, y, 9.5, c.faint, { anchor: 'end', tracking: 0.03 });

  y += g.lead;
  const face = o.headingFace ?? 'black';
  say(face, o.heading, L, y, fit(face, o.heading, col, face === 'black' ? g.head : g.head * 0.76), c.text);
  const size = (str) => fit('title', str, g.name.w, g.name.max, 0.012);
  const names = size(o.name) < g.name.max * 0.4 ? halves(o.name) : [o.name];
  const ts = Math.min(g.name.max / names.length, ...names.map(size));
  y += g.nameGap;
  names.forEach((part, i) => {
    const { up, down } = extent('title', part, ts);
    y += Math.max(capHeight('title', ts), up - 2);
    p.add(engraved(p, part, L - 1, y, ts, c, uv, i || ''));
    y += Math.max(0, down - 2) + (i < names.length - 1 ? 9 : g.bodyGap);
  });
  for (const line of wrap('italic', o.body, g.body, col)) {
    say('italic', line, L, y, g.body, c.text);
    y += g.body * 1.36;
  }

  p.add(seal(p, o.fingerprint, S.x, S.y, S.r, c, { sketch: 0.16 }));
  say('mono', o.sealLabel, S.x, S.y + S.r + 17, fit('mono', o.sealLabel, S.r * 1.7, 8, 0.08), c.faint, { anchor: 'middle', tracking: 0.08 });

  // dates and the signature
  let [fx, fy] = g.fields.at;
  for (const [k, v] of o.fields) {
    say('mono', k, fx, fy, 8.2, c.faint, { tracking: 0.1 });
    say('bold', v, fx, fy + 20, 17, c.text);
    fx += g.fields.step[0];
    fy += g.fields.step[1];
  }
  const { x, y: base, w } = g.sign;
  p.add(`<path d="M${x} ${base}h${w}" stroke="${c.faint}" stroke-width=".6"/>`);
  say('mono', o.signedLabel, x, base + 18, fit('mono', o.signedLabel, w, 8, 0.08), c.faint, { tracking: 0.08 });
  p.add(`<path d="${signature(o.signature, x + 8, base - 7, w * 0.88, w * 0.245)}" fill="none" stroke="${c.pen}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`);
  return p;
}
