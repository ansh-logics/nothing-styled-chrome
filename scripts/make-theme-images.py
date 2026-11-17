#!/usr/bin/env python3
"""Draw the dot-grid tiles used behind the tab strip by the two browser themes,
and copy the app icon into each theme. Standard library only.
Run: python3 scripts/make-theme-images.py"""
import os
import shutil
import struct
import zlib

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

THEMES = {
    "nothing-dark": {"bg": (0, 0, 0), "dot": (34, 34, 34)},
    "nothing-light": {"bg": (232, 232, 228), "dot": (208, 208, 203)},
}

TILE = 14      # dot spacing in px (the tile repeats)
RADIUS = 1.25  # dot radius in px


def tile(bg, dot):
    ss = 4
    rows = []
    c = TILE / 2
    for py in range(TILE):
        row = bytearray([0])
        for px in range(TILE):
            hit = 0
            for sy in range(ss):
                for sx in range(ss):
                    x = px + (sx + 0.5) / ss
                    y = py + (sy + 0.5) / ss
                    if (x - c) ** 2 + (y - c) ** 2 <= RADIUS ** 2:
                        hit += 1
            a = hit / (ss * ss)
            row += bytes(round(bg[i] * (1 - a) + dot[i] * a) for i in range(3))
        rows.append(bytes(row))
    return b"".join(rows)


def png(w, h, raw):
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


if __name__ == "__main__":
    for name, t in THEMES.items():
        out = os.path.join(ROOT, "themes", name, "images")
        os.makedirs(out, exist_ok=True)
        with open(os.path.join(out, "frame.png"), "wb") as f:
            f.write(png(TILE, TILE, tile(t["bg"], t["dot"])))
        shutil.copy(os.path.join(ROOT, "icons", "icon128.png"), os.path.join(out, "icon128.png"))
        print("wrote", f"themes/{name}/images/frame.png")
