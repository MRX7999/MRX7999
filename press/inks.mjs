// Ink sets. `day` is paper on a desk; `uv` is the same paper under a lamp, where
// ordinary ink goes dull and only the fluorescent parts light up.
export const LIGHTS = ['day', 'uv'];

export const SHEET = {
  day: {
    paper: '#e8efe6',
    edge: '#c3d0c4',
    ink: '#14352f',
    text: '#182b27',
    faint: '#486359',
    red: '#b3202a',
    pen: '#24367a',
    iris: ['#3f8f80', '#a98f3c', '#b4606f'],
    seal: ['#14352f', '#a3303c', '#14352f'],
    band: '#14352f',
    thread: '#dfe9de',
    face: '#e8efe6',
    glow: '#14352f',
    block: '#14352f',
  },
  uv: {
    paper: '#10131f',
    edge: '#2a3049',
    ink: '#7d88b4',
    text: '#c9cfe6',
    faint: '#7f89ad',
    red: '#ff8a5c',
    pen: '#8b9be6',
    iris: ['#2b3355', '#2d3454', '#2f3353'],
    seal: ['#b4ee66', '#ff8a5c', '#b4ee66'],
    band: '#171b2b',
    thread: '#3f4a78',
    face: '#10131f',
    glow: '#b4ee66',
    block: '#3a446f',
  },
};

/** One ink per work, the way banknotes of one series differ by colour. */
export const SERIES = {
  green: { day: '#17564a', uv: '#b4ee66' },
  blue: { day: '#23408a', uv: '#7cc4ff' },
  violet: { day: '#5d3a86', uv: '#cda2ff' },
  crimson: { day: '#94253b', uv: '#ff8a7a' },
  ochre: { day: '#7b5412', uv: '#ffcf5c' },
};
export const SERIES_KEYS = Object.keys(SERIES);

export const FIBRES = ['#ff8a5c', '#6fc0ff', '#b4ee66'];
