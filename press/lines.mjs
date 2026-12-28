// Line work: guilloche bands, rosettes, relief print, perforation, signature.
// Every shape is a set of parametric curves fitted with cubic segments.
import { createHash } from 'node:crypto';
import { contours, r2 } from './type.mjs';

const TAU = Math.PI * 2;

/** Rosettes are drawn on this grid, in integers: wrap them in scale(GRID). */
export const GRID = 0.05;

/** Deterministic byte stream: the hash itself first, then its extensions. */
export function stream(seed) {
  let block = Buffer.from(seed);
  let i = 0;
  const byte = () => {
    if (i === block.length) {
      block = createHash('sha256').update(block).digest();
      i = 0;
    }
    return block[i++];
  };
  const unit = () => (byte() * 256 + byte()) / 65535;
  return {
    byte,
    unit,
    range: (a, b) => a + (b - a) * unit(),
    pick: (list) => list[byte() % list.length],
  };
}

/**
 * Fit a parametric curve f(t), t in [0,1], with n cubic segments. Samples are
 * evenly spaced, so every first handle mirrors the previous one and the short
 * "s" command is exact. `q` is the grid step: coordinates come out as integers
 * in units of q, to be drawn inside scale(q).
 */
export function curve(f, n, closed = false, q = 1) {
  const h = 1 / n;
  const e = h / 50;
  const fmt = q === 1 ? r2 : (v) => String(Math.round(v) || 0);
  const snap = q === 1 ? (v) => Math.round(v * 100) / 100 : Math.round;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i * h;
    const [x, y] = f(t);
    const [xa, ya] = f(t - e);
    const [xb, yb] = f(t + e);
    const m = h / (6 * e * q);
    pts.push([x / q, y / q, (xb - xa) * m, (yb - ya) * m]);
  }
  let px = snap(pts[0][0]);
  let py = snap(pts[0][1]);
  let d = `M${fmt(px)} ${fmt(py)}`;
  const join = (nums) => nums.map(fmt).reduce((s, v, j) => s + (j && !v.startsWith('-') ? ' ' : '') + v, '');
  for (let i = 1; i <= n; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const ex = snap(b[0] - px);
    const ey = snap(b[1] - py);
    const tail = [b[0] - b[2] - px, b[1] - b[3] - py, ex, ey];
    const part = i === 1 ? join([a[0] + a[2] - px, a[1] + a[3] - py, ...tail]) : join(tail);
    d += (i === 1 ? 'c' : i === 2 ? 's' : part.startsWith('-') ? '' : ' ') + part;
    px += ex;
    py += ey;
  }
  return closed ? d + 'z' : d;
}

/** A band of `strands` sine threads woven between two envelopes around a circle. */
function ringBand(cx, cy, { inner, outer, lobesIn, lobesOut, ampIn, ampOut, waves, strands, twist = 0, phase = 0 }) {
  const out = [];
  const seg = Math.max(36, Math.ceil(waves * 3.5), lobesIn * 5, lobesOut * 5);
  for (let k = 0; k < strands; k++) {
    const shift = (TAU * k) / strands;
    out.push(
      curve(
        (t) => {
          const a = TAU * t;
          const lo = inner + ampIn * Math.cos(lobesIn * a + phase);
          const hi = outer + ampOut * Math.cos(lobesOut * a + phase + twist);
          const r = (lo + hi) / 2 + ((hi - lo) / 2) * Math.sin(waves * a + shift);
          return [cx + r * Math.cos(a - Math.PI / 2), cy + r * Math.sin(a - Math.PI / 2)];
        },
        seg,
        true,
        GRID,
      ),
    );
  }
  return out;
}

/**
 * The seal. Everything about it (number of petals, how the threads cross, how
 * deep the lobes are) is read from the bytes of `seed`, normally the SHA-256
 * fingerprint of a certificate, so two certificates never get the same seal.
 * `pitch` is the distance between neighbouring threads, in pixels.
 */
export function rosette(seed, cx, cy, radius, pitch = 1.7) {
  const s = stream(seed);
  const petals = s.pick([6, 7, 8, 9, 10, 11, 12, 13, 14, 16]);
  const heart = s.pick([5, 6, 7, 8, 9, 10, 12]);
  const cut = [s.range(0.58, 0.7), s.range(0.3, 0.4)];
  const threads = (r, waves) => Math.min(24, Math.max(5, Math.round((TAU * r * radius) / (waves * pitch))));
  const band = (o) => ringBand(cx, cy, {
    ...o,
    inner: radius * o.inner,
    outer: radius * o.outer,
    ampIn: radius * o.ampIn,
    ampOut: radius * o.ampOut,
    strands: threads((o.inner + o.outer) / 2, o.waves),
  });
  const few = (n, list) => {
    const k = s.pick(list);
    return n * (n * k > 40 ? Math.max(1, k - 1) : k);
  };
  return {
    petals,
    bands: [
      band({
        outer: 0.93,
        inner: cut[0],
        ampOut: s.range(0.03, 0.07),
        ampIn: s.range(0.02, 0.09),
        lobesOut: petals,
        lobesIn: petals,
        twist: s.pick([0, Math.PI, Math.PI / 2]),
        waves: few(petals, [1, 2, 2, 3]),
      }),
      band({
        outer: cut[0] + s.range(0.02, 0.1),
        inner: cut[1],
        ampOut: s.range(0.03, 0.08),
        ampIn: s.range(0.03, 0.08),
        lobesOut: petals,
        lobesIn: heart,
        twist: s.pick([0, Math.PI]),
        waves: few(petals, [1, 1, 2]),
      }),
      band({
        outer: cut[1] - 0.02,
        inner: s.range(0.08, 0.15),
        ampOut: s.range(0.01, 0.05),
        ampIn: s.range(0.01, 0.03),
        lobesOut: heart,
        lobesIn: heart,
        twist: s.pick([0, Math.PI]),
        waves: few(heart, [1, 2]),
      }),
    ],
  };
}

/** One period of a braid along the x axis; the frame repeats it. */
export function braidCell({ amp, period, strands }) {
  return Array.from({ length: strands }, (_, k) => curve((t) => [period * t, amp * Math.sin(TAU * t + (TAU * k) / strands)], 6)).join('');
}

/** Coverage raster of closed contours (even-odd), then a box blur: a height map. */
function heightMap(polys, w, h, cell, blur) {
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  let map = new Float64Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    const y = (r + 0.5) * cell;
    const hits = [];
    for (const p of polys)
      for (let i = 0; i < p.length; i++) {
        const [xa, ya] = p[i];
        const [xb, yb] = p[(i + 1) % p.length];
        if (ya > y !== yb > y) hits.push([xa + ((y - ya) / (yb - ya)) * (xb - xa), yb > ya ? 1 : -1]);
      }
    hits.sort((a, b) => a[0] - b[0]);
    let wind = 0;
    for (let i = 0; i + 1 < hits.length; i++) {
      wind += hits[i][1];
      if (!wind) continue;
      const from = Math.max(0, Math.round(hits[i][0] / cell));
      const to = Math.min(cols, Math.round(hits[i + 1][0] / cell));
      for (let c = from; c < to; c++) map[r * cols + c] = 1;
    }
  }
  const rad = Math.max(1, Math.round(blur / cell));
  const pass = (src, stepA, stepB, na, nb) => {
    const dst = new Float64Array(src.length);
    for (let b = 0; b < nb; b++) {
      let sum = 0;
      for (let a = -rad; a <= rad; a++) sum += a >= 0 && a < na ? src[b * stepB + a * stepA] : 0;
      for (let a = 0; a < na; a++) {
        dst[b * stepB + a * stepA] = sum / (2 * rad + 1);
        const out = a - rad;
        const inn = a + rad + 1;
        sum += (inn < na ? src[b * stepB + inn * stepA] : 0) - (out >= 0 ? src[b * stepB + out * stepA] : 0);
      }
    }
    return dst;
  };
  for (let i = 0; i < 2; i++) {
    map = pass(map, 1, cols, cols, rows);
    map = pass(map, cols, 1, rows, cols);
  }
  return (x, y) => {
    const c = x / cell - 0.5;
    const r = y / cell - 0.5;
    const c0 = Math.floor(c);
    const r0 = Math.floor(r);
    const at = (cc, rr) => (cc < 0 || rr < 0 || cc >= cols || rr >= rows ? 0 : map[rr * cols + cc]);
    const fx = c - c0;
    const fy = r - r0;
    return (at(c0, r0) * (1 - fx) + at(c0 + 1, r0) * fx) * (1 - fy) + (at(c0, r0 + 1) * (1 - fx) + at(c0 + 1, r0 + 1) * fx) * fy;
  };
}

function simplify(pts, tol) {
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [xa, ya] = pts[a];
    const [xb, yb] = pts[b];
    let worst = 0;
    let at = 0;
    for (let i = a + 1; i < b; i++) {
      const dev = Math.abs(ya + ((pts[i][0] - xa) / (xb - xa)) * (yb - ya) - pts[i][1]);
      if (dev > worst) {
        worst = dev;
        at = i;
      }
    }
    if (worst > tol) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

const polyline = (pts) => {
  const one = (v) => Math.round(v * 10) / 10;
  let cx = one(pts[0][0]);
  let cy = one(pts[0][1]);
  let d = `M${r2(cx)} ${r2(cy)}l`;
  pts.slice(1).forEach(([nx, ny], i) => {
    const dx = one(nx - cx);
    const dy = one(ny - cy);
    const a = r2(dx);
    const b = r2(dy);
    d += (i === 0 || a.startsWith('-') ? '' : ' ') + a + (b.startsWith('-') ? '' : ' ') + b;
    cx = one(cx + dx);
    cy = one(cy + dy);
  });
  return d;
};

/**
 * Relief print: parallel wavy lines pushed up wherever the word is, the way a
 * medal-ruling machine draws. The word reads from a distance and dissolves
 * into lines up close. `lit` holds only the stretches that lie on the letters:
 * under the lamp they glow.
 */
export function relief({ x, y, w, h, word, face, size, tracking = 0, at, gap, lift, wave, period, blur, skew = 0.35 }) {
  const map = heightMap(contours(face, word, size, at[0] - x, at[1] - y, tracking), w, h, 1, blur);
  const all = [];
  const lit = [];
  for (let row = 0; row * gap <= h + lift; row++) {
    const base = row * gap;
    const pts = [];
    let run = [];
    const flush = () => {
      if (run.length > 3) lit.push(polyline(simplify(run, 0.12)));
      run = [];
    };
    for (let px = 0; px <= w; px += 1.5) {
      const high = map(px, base);
      const p = [x + px, y + base + wave * Math.sin((TAU * (px + base * skew)) / period) - lift * high];
      pts.push(p);
      if (high > 0.42) run.push(p);
      else flush();
    }
    flush();
    all.push(polyline(simplify(pts, 0.12)));
  }
  return { all, lit };
}

/** The same ground without a word on it, for plates that are printed often. */
export function ground({ x, y, w, h, gap, wave, period, skew = 0.35 }) {
  const out = [];
  const half = period / 2;
  const n = Math.ceil(w / half) + 2;
  for (let base = 0; base <= h; base += gap) {
    const from = -((base * skew) % period) - period / 2;
    out.push(`M${r2(x + from)} ${r2(y + base)}q${r2(half / 2)} ${r2(-wave * 2)} ${r2(half)} 0${`t${r2(half)} 0`.repeat(n)}`);
  }
  return out;
}

/**
 * A signature drawn from signature bytes. The pen makes eleven strokes; the
 * height, width, loop and tail of each one come from the next bytes.
 */
export function signature(bytes, x, y, w, h) {
  const s = stream(bytes);
  const strokes = Array.from({ length: 11 }, (_, i) => ({
    up: i === 0 ? 1 : i === 6 ? 0.8 : 0.22 + 0.34 * s.unit(),
    down: i === 3 || i === 8 ? 0.16 + 0.18 * s.unit() : 0.06 * s.unit(),
    width: 0.7 + 0.6 * s.unit(),
    loop: s.unit(),
  }));
  const total = strokes.reduce((sum, g) => sum + g.width, 0);
  let at = x;
  let d = `M${r2(x)} ${r2(y)}`;
  const c = (...n) => `C${n.map(r2).join(' ')}`;
  for (const { up, down, width, loop } of strokes) {
    const dx = (w * 0.86 * width) / total;
    const top = y - h * up;
    const low = y + h * down;
    const lean = h * up * 0.42;
    const l = dx * (0.35 + 0.5 * loop);
    d += c(at + dx * 0.35, y - h * 0.04, at + lean + l, top + h * up * 0.25, at + lean + dx * 0.1, top);
    d += c(at + lean - l * 0.7, top - h * 0.02, at + dx * 0.35, low - h * 0.1, at + dx * 0.62, low);
    d +=
      down > 0.1
        ? c(at + dx * 0.75, low + h * 0.06, at + dx * 0.8, y + h * 0.06, at + dx, y)
        : `Q${r2(at + dx * 0.8)} ${r2(low + h * 0.05)} ${r2(at + dx)} ${r2(y)}`;
    at += dx;
  }
  return d + c(at + w * 0.05, y - h * 0.1, x + w * 0.96, y - h * 0.25, x + w, y - h * 0.12);
}

/** Outline of a sheet with perforated edges. `sides` lists the edges that have holes. */
export function perforated(x, y, w, h, hole, pitch, sides = 'tblr') {
  const edge = (len, axis, dir, on) => {
    if (!on) return axis === 'x' ? `h${r2(dir * len)}` : `v${r2(dir * len)}`;
    const n = Math.floor((len - hole) / pitch);
    const lead = (len - n * pitch) / 2 + (pitch - 2 * hole) / 2;
    const gap = pitch - 2 * hole;
    const mv = (v) => (axis === 'x' ? `h${r2(dir * v)}` : `v${r2(dir * v)}`);
    const arc = axis === 'x' ? `a${hole} ${hole} 0 0 0 ${r2(dir * 2 * hole)} 0` : `a${hole} ${hole} 0 0 0 0 ${r2(dir * 2 * hole)}`;
    return mv(lead) + Array.from({ length: n }, () => arc).join(mv(gap)) + mv(lead);
  };
  return (
    `M${r2(x)} ${r2(y)}` +
    edge(w, 'x', 1, sides.includes('t')) +
    edge(h, 'y', 1, sides.includes('r')) +
    edge(w, 'x', -1, sides.includes('b')) +
    edge(h, 'y', -1, sides.includes('l')) +
    'z'
  );
}
