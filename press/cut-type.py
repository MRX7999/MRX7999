#!/usr/bin/env python3
"""Cut the glyphs the press needs out of the OFL fonts and write them to type.json.

Run it only when a typeface or the character set changes:

    python3 -m venv .venv && .venv/bin/pip install fonttools==4.69.1 uharfbuzz==0.57.0
    .venv/bin/python press/cut-type.py /path/to/fonts

Outlines are stored as relative SVG paths in font units (y axis up), kerning as
pair adjustments measured with HarfBuzz. Node never touches a font file.
"""
import json
import string
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont

LATIN = string.ascii_letters + string.digits
CYR = "".join(chr(c) for c in range(0x410, 0x450)) + "Ёё"
PUNCT = " .,:;!?'\"()[]/+-–—·№«»%&@#*=<>_~’“”…×→"

FACES = {
    # key: (file, characters)
    "title": ("Diplomata.ttf", LATIN + "-._ "),
    "black": ("Jacquard24.ttf", LATIN + " .,:-"),
    "text": ("OldStandard.ttf", LATIN + CYR + PUNCT + "ﬁﬂ"),
    "italic": ("OldStandard-Italic.ttf", LATIN + CYR + PUNCT + "ﬁﬂ"),
    "bold": ("OldStandard-Bold.ttf", LATIN + CYR + PUNCT + "ﬁﬂ"),
    "mono": ("PlexMono-Medium.ttf", LATIN + CYR + PUNCT),
}


def num(v):
    v = round(v, 1)
    return str(int(v)) if v == int(v) else str(v).replace("0.", ".", 1) if abs(v) < 1 else str(v)


class RelPen(BasePen):
    def __init__(self, glyphset):
        super().__init__(glyphset)
        self.out, self.at, self.start = [], (0, 0), (0, 0)

    def _emit(self, cmd, *pts):
        x0, y0 = self.at
        self.out.append(cmd + " ".join(f"{num(x - x0)} {num(y - y0)}" for x, y in pts))
        self.at = pts[-1]

    def _moveTo(self, p):
        self._emit("m", p)
        self.start = p

    def _lineTo(self, p):
        dx, dy = p[0] - self.at[0], p[1] - self.at[1]
        if dx == 0 and dy == 0:
            return
        if dy == 0:
            self.out.append("h" + num(dx))
        elif dx == 0:
            self.out.append("v" + num(dy))
        else:
            self._emit("l", p)
            return
        self.at = p

    def _curveToOne(self, a, b, c):
        self._emit("c", a, b, c)

    def _qCurveToOne(self, a, b):
        self._emit("q", a, b)

    def _closePath(self):
        self.out.append("z")
        self.at = self.start

    _endPath = _closePath


def cut(path, chars):
    font = TTFont(path)
    cmap, glyphs = font.getBestCmap(), font.getGlyphSet()
    face = hb.Face(hb.Blob.from_file_path(str(path)))
    shaper = hb.Font(face)

    def advance(s):
        buf = hb.Buffer()
        buf.add_str(s)
        buf.guess_segment_properties()
        hb.shape(shaper, buf, {"liga": False, "clig": False, "calt": False, "kern": True})
        return sum(p.x_advance for p in buf.glyph_positions)

    out, single, missing = {}, {}, []
    for ch in dict.fromkeys(chars):
        if ord(ch) not in cmap:
            missing.append(ch)
            continue
        pen = RelPen(glyphs)
        glyphs[cmap[ord(ch)]].draw(pen)
        single[ch] = advance(ch)
        out[ch] = [single[ch], "".join(pen.out)]

    def script(ch):
        return "c" if "\u0400" <= ch <= "\u04ff" else "l" if ch.isalpha() else "n"

    kern = {}
    for a in out:
        for b in out:
            if {script(a), script(b)} == {"c", "l"}:
                continue
            k = advance(a + b) - single[a] - single[b]
            if k:
                kern[a + b] = k
    os2 = font["OS/2"]
    return {
        "upem": font["head"].unitsPerEm,
        "cap": getattr(os2, "sCapHeight", 0) or 700,
        "glyphs": out,
        "kern": kern,
    }, missing


def main():
    src = Path(sys.argv[1])
    dest = Path(__file__).with_name("type.json")
    faces = {}
    for key, (name, chars) in FACES.items():
        faces[key], missing = cut(src / name, chars)
        print(f"{key:7} {len(faces[key]['glyphs']):4} glyphs {len(faces[key]['kern']):5} kern pairs"
              + (f"  missing: {''.join(missing)}" if missing else ""))
    dest.write_text(json.dumps(faces, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"{dest} {dest.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
