#!/usr/bin/env python3
"""Draw the extension icons (a dot-matrix "home" glyph on black, one red dot).
Pure standard library: writes PNGs with zlib. Run: python3 scripts/make-icons.py"""
import math
import os
import struct
import zlib

GRID = [  # 7x7 house shape
    "0001000",
    "0011100",
    "0111110",
    "1111111",
    "0111110",
    "0110110",
    "0110110",
]
RED = (215, 25, 33)
ON = (244, 244, 244)
OFF = (38, 38, 38)
BG = (0, 0, 0)


def render(size):
    ss = 4  # supersampling
    S = size * ss
    radius_corner = S * 0.22
    cell = S * 0.72 / 7
    origin = (S - cell * 7) / 2
    dot_r = cell * 0.36
    red_c = (origin + cell * 6.5 + cell * 0.2, origin - cell * 0.15)
    red_r = cell * 0.42

    rows = []
    for py in range(size):
        row = bytearray()
        for px in range(size):
            acc = [0, 0, 0, 0]
            for sy in range(ss):
                for sx in range(ss):
                    x = px * ss + sx + 0.5
                    y = py * ss + sy + 0.5
                    # rounded square mask
                    cx = min(max(x, radius_corner), S - radius_corner)
                    cy = min(max(y, radius_corner), S - radius_corner)
                    if (x - cx) ** 2 + (y - cy) ** 2 > radius_corner ** 2:
                        continue
                    col = BG
                    gx = int((x - origin) // cell)
                    gy = int((y - origin) // cell)
                    if 0 <= gx < 7 and 0 <= gy < 7:
                        ccx = origin + (gx + 0.5) * cell
                        ccy = origin + (gy + 0.5) * cell
                        if (x - ccx) ** 2 + (y - ccy) ** 2 <= dot_r ** 2:
                            col = ON if GRID[gy][gx] == "1" else OFF
                    if size >= 32 and (x - red_c[0]) ** 2 + (y - red_c[1]) ** 2 <= red_r ** 2:
                        col = RED
                    acc[0] += col[0]
                    acc[1] += col[1]
                    acc[2] += col[2]
                    acc[3] += 255
            n = ss * ss
            a = acc[3] / n
            if a:
                row += bytes([int(acc[0] / (acc[3] / 255)), int(acc[1] / (acc[3] / 255)), int(acc[2] / (acc[3] / 255)), int(a)])
            else:
                row += bytes([0, 0, 0, 0])
        rows.append(bytes([0]) + bytes(row))
    return b"".join(rows)


def png(size, raw):
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "icons")
    os.makedirs(out, exist_ok=True)
    for s in (16, 32, 48, 128):
        with open(os.path.join(out, f"icon{s}.png"), "wb") as f:
            f.write(png(s, render(s)))
        print("wrote", f"icons/icon{s}.png")
