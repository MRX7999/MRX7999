// Typesetting with outlines from type.json. No font files and no <text>: GitHub
// shows README pictures through <img>, where web fonts are not available.
import { readFileSync } from 'node:fs';

const faces = JSON.parse(readFileSync(new URL('./type.json', import.meta.url), 'utf8'));

export const r2 = (n) => {
  const s = (Math.round(n * 100) / 100).toString();
  return s.startsWith('0.') ? s.slice(1) : s.startsWith('-0.') ? '-' + s.slice(2) : s === '-0' ? '0' : s;
};

/** Ligatures only where the face has them. */
export const lig = (face, s) => (faces[face].glyphs['ﬁ'] ? s.replaceAll('fi', 'ﬁ').replaceAll('fl', 'ﬂ') : s);

/** Glyph positions in font units: [[char, x], ...] and the total advance. */
export function layout(face, str, tracking = 0) {
  const { glyphs, kern, upem } = faces[face];
  const out = [];
  let x = 0;
  let prev = '';
  for (const ch of lig(face, str)) {
    const g = glyphs[ch];
    if (!g) throw new Error(`no glyph ${JSON.stringify(ch)} in "${face}"`);
    x += kern[prev + ch] ?? 0;
    out.push([ch, x]);
    x += g[0] + tracking * upem;
    prev = ch;
  }
  return { glyphs: out, width: out.length ? x - tracking * upem : 0 };
}

export const measure = (face, str, size, tracking = 0) =>
  (layout(face, str, tracking).width * size) / faces[face].upem;

/** Largest size not above `max` that keeps the string within `width`. */
export const fit = (face, str, width, max, tracking = 0) =>
  Math.min(max, (width / measure(face, str, 1, tracking)));

export const capHeight = (face, size) => (faces[face].cap * size) / faces[face].upem;

/** Greedy line breaking. */
export function wrap(face, str, size, width) {
  const lines = [];
  let line = '';
  for (const word of str.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(face, next, size) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Breaks a long login in two, at the hyphen nearest to the middle if there is one. */
export function halves(name) {
  const half = name.length / 2;
  let cut = Math.ceil(half);
  let best = half * 0.6;
  for (let i = 1; i < name.length; i++)
    if (name[i - 1] === '-' && Math.abs(i - half) < best) {
      best = Math.abs(i - half);
      cut = i;
    }
  return [name.slice(0, cut), name.slice(cut)];
}

/** How far the ink of a string really goes above and below its baseline. */
export function extent(face, str, size) {
  const ys = contours(face, str, size, 0, 0).flat().map(([, y]) => y);
  return { up: -Math.min(0, ...ys), down: Math.max(0, ...ys) };
}

/** Absolute contours, flattened: used to raster a word for the relief print. */
export function contours(face, str, size, x0, y0, tracking = 0) {
  const k = size / faces[face].upem;
  const out = [];
  for (const [ch, gx] of layout(face, str, tracking).glyphs) {
    let x = 0;
    let y = 0;
    let start = [0, 0];
    let poly = [];
    const put = (px, py) => poly.push([x0 + (gx + px) * k, y0 - py * k]);
    const flush = () => {
      if (poly.length > 2) out.push(poly);
      poly = [];
    };
    for (const [, cmd, args] of faces[face].glyphs[ch][1].matchAll(/([a-z])([^a-z]*)/g)) {
      const n = (args.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
      if (cmd === 'm') {
        flush();
        x += n[0];
        y += n[1];
        start = [x, y];
        put(x, y);
      } else if (cmd === 'l') put((x += n[0]), (y += n[1]));
      else if (cmd === 'h') put((x += n[0]), y);
      else if (cmd === 'v') put(x, (y += n[0]));
      else if (cmd === 'q' || cmd === 'c') {
        const p = [[x, y]];
        for (let i = 0; i < n.length; i += 2) p.push([x + n[i], y + n[i + 1]]);
        for (let s = 1; s <= 8; s++) {
          const t = s / 8;
          let q = p;
          while (q.length > 1) q = q.slice(1).map((b, i) => [q[i][0] + (b[0] - q[i][0]) * t, q[i][1] + (b[1] - q[i][1]) * t]);
          put(q[0][0], q[0][1]);
        }
        [x, y] = p.at(-1);
      } else {
        [x, y] = start;
        flush();
      }
    }
    flush();
  }
  return out;
}

/** One SVG document: collects glyph definitions and body markup. */
export class Plate {
  constructor(width, height, title) {
    this.width = width;
    this.height = height;
    this.title = title;
    this.used = new Map();
    this.defs = [];
    this.css = [];
    this.body = [];
  }

  add(...markup) {
    this.body.push(...markup);
    return this;
  }

  glyph(face, ch) {
    const key = face + ch;
    if (!this.used.has(key)) this.used.set(key, [`g${this.used.size.toString(36)}`, faces[face].glyphs[ch][1]]);
    return this.used.get(key)[0];
  }

  /** A line of type. `attrs` go to the group, so one fill or class paints it. */
  text(face, str, x, y, size, { anchor = 'start', tracking = 0, attrs = '' } = {}) {
    const { glyphs, width } = layout(face, str, tracking);
    const k = size / faces[face].upem;
    const dx = anchor === 'middle' ? (width * k) / 2 : anchor === 'end' ? width * k : 0;
    const uses = glyphs
      .filter(([ch]) => ch !== ' ')
      .map(([ch, gx]) => `<use href="#${this.glyph(face, ch)}" x="${r2(gx)}"/>`)
      .join('');
    return `<g ${attrs} transform="translate(${r2(x - dx)} ${r2(y)})scale(${+k.toFixed(5)} ${-k.toFixed(5)})">${uses}</g>`;
  }

  /** Type set around a circle, evenly spread over `span` radians from `from`. */
  ring(face, str, cx, cy, radius, size, { from = -Math.PI / 2, span = 2 * Math.PI, attrs = '' } = {}) {
    const { upem, glyphs } = faces[face];
    const k = size / upem;
    const chars = [...str];
    const uses = chars
      .map((ch, i) => {
        if (ch === ' ') return '';
        const a = from + (span * (i + 0.5)) / chars.length;
        const deg = (a * 180) / Math.PI + 90;
        return `<use href="#${this.glyph(face, ch)}" transform="translate(${r2(cx + radius * Math.cos(a))} ${r2(cy + radius * Math.sin(a))})rotate(${r2(deg)})scale(${+k.toFixed(5)} ${-k.toFixed(5)})translate(${r2(-glyphs[ch][0] / 2)})"/>`;
      })
      .join('');
    return `<g ${attrs}>${uses}</g>`;
  }

  /** Type set along a polyline of straight runs: the microprint. */
  micro(face, str, runs, size, pitch, attrs = '') {
    const { upem } = faces[face];
    const k = size / upem;
    let i = 0;
    const out = [];
    for (const [x0, y0, x1, y1] of runs) {
      const len = Math.hypot(x1 - x0, y1 - y0);
      const deg = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
      const n = Math.floor(len / pitch);
      const step = len / n / k;
      let uses = '';
      for (let j = 0; j < n; j++, i++) {
        const ch = str[i % str.length];
        if (ch !== ' ') uses += `<use href="#${this.glyph(face, ch)}" x="${Math.round(j * step)}"/>`;
      }
      out.push(`<g transform="translate(${r2(x0)} ${r2(y0)})rotate(${r2(deg)})scale(${+k.toFixed(5)} ${-k.toFixed(5)})">${uses}</g>`);
    }
    return `<g ${attrs}>${out.join('')}</g>`;
  }

  toString() {
    const glyphs = [...this.used.values()].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('');
    const css = this.css.length ? `<style>${this.css.join('')}</style>` : '';
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${this.width}" height="${this.height}" viewBox="0 0 ${this.width} ${this.height}" role="img">` +
      `<title>${this.title.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c])}</title>` +
      `${css}<defs>${glyphs}${this.defs.join('')}</defs>${this.body.join('')}</svg>\n`
    );
  }
}
