#!/usr/bin/env python3
"""
Import a hand-made / generated character sheet into the game's sprite format.

Input : a loose sheet on a solid dark background, 3 rows of poses
        (idle 4, run 6, jump 4), frames at arbitrary positions.
Output: assets/sprites/hero.png        – uniform grid, transparent, feet-aligned
        src/game/sprites/hero.meta.json – frame size + row layout (read by heroSprite.ts)

Usage:
  python3 scripts/import-sprite-sheet.py [input.png] [--height 56] [--bg-max 28]

Requires Pillow (pip install pillow).
"""
from __future__ import annotations

import argparse
import json
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
EXPECTED_ROWS = [4, 6, 4]  # idle, run, jump
MIN_COMPONENT_AREA = 120  # source px²; smaller blobs are background noise
BAND_GAP = 20  # empty source rows that separate pose rows
FRAME_GAP = 24  # empty source columns that separate frames in a row


def parse_args():
    p = argparse.ArgumentParser()
    p.add_argument('input', nargs='?', default=str(ROOT / 'assets/sprites/maria.png'))
    p.add_argument('--height', type=int, default=56, help='standing character height in game px')
    p.add_argument('--bg-max', type=int, default=28, help='max channel value treated as background black')
    p.add_argument('--bg-light', action='store_true',
                   help='background is near-white instead of near-black (uses --bg-max as distance from 255)')
    p.add_argument('--name', default='hero',
                   help="output name: 'hero' (Maria's default) or an outfit id, e.g. forest_hoodie")
    return p.parse_args()


def background_mask(img: Image.Image, bg_max: int, light: bool = False) -> bytearray:
    """Flood-fill near-black (or near-white with light=True) pixels connected to the border."""
    w, h = img.size
    data = img.getdata()
    if light:
        is_dark = bytearray(1 if min(c[0], c[1], c[2]) >= 255 - bg_max else 0 for c in data)
    else:
        is_dark = bytearray(1 if max(c[0], c[1], c[2]) <= bg_max else 0 for c in data)
    # Already-transparent pixels are background wherever they are.
    bg = bytearray(1 if c[3] < 128 else 0 for c in data)
    q: deque[int] = deque()
    seeded: set[int] = set()
    for x in range(w):
        for i in (x, (h - 1) * w + x):
            if (is_dark[i] or bg[i]) and i not in seeded:
                seeded.add(i)
                bg[i] = 1
                q.append(i)
    for y in range(h):
        for i in (y * w, y * w + w - 1):
            if (is_dark[i] or bg[i]) and i not in seeded:
                seeded.add(i)
                bg[i] = 1
                q.append(i)
    while q:
        i = q.popleft()
        x, y = i % w, i // w
        for n, ok in ((i - 1, x > 0), (i + 1, x < w - 1), (i - w, y > 0), (i + w, y < h - 1)):
            if ok and is_dark[n] and not bg[n]:  # flood through dark pixels only
                bg[n] = 1
                q.append(n)
    return bg


def drop_small_components(opaque: bytearray, w: int, h: int) -> None:
    """Clear 8-connected blobs smaller than MIN_COMPONENT_AREA (dust/specks)."""
    seen = bytearray(w * h)
    for start in range(w * h):
        if not opaque[start] or seen[start]:
            continue
        comp = [start]
        seen[start] = 1
        k = 0
        while k < len(comp):
            i = comp[k]
            k += 1
            x, y = i % w, i // w
            for dy in (-1, 0, 1):
                ny = y + dy
                if ny < 0 or ny >= h:
                    continue
                for dx in (-1, 0, 1):
                    nx = x + dx
                    if 0 <= nx < w:
                        n = ny * w + nx
                        if opaque[n] and not seen[n]:
                            seen[n] = 1
                            comp.append(n)
        if len(comp) < MIN_COMPONENT_AREA:
            for i in comp:
                opaque[i] = 0


def segments(counts: list[int], gap: int) -> list[tuple[int, int]]:
    """Runs of non-zero counts, merging runs separated by fewer than `gap` zeros."""
    runs: list[list[int]] = []
    for i, c in enumerate(counts):
        if not c:
            continue
        if runs and i - runs[-1][1] <= gap:
            runs[-1][1] = i
        else:
            runs.append([i, i])
    return [(a, b) for a, b in runs]


def force_count(segs: list[tuple[int, int]], n: int) -> list[tuple[int, int]]:
    """Merge the closest neighbours until exactly n segments remain."""
    segs = list(segs)
    while len(segs) > n:
        gaps = [segs[i + 1][0] - segs[i][1] for i in range(len(segs) - 1)]
        i = gaps.index(min(gaps))
        segs[i : i + 2] = [(segs[i][0], segs[i + 1][1])]
    return segs


def main():
    args = parse_args()
    src = Image.open(args.input).convert('RGBA')
    w, h = src.size
    print(f'input {args.input} ({w}×{h})')

    bg = background_mask(src, args.bg_max, args.bg_light)
    opaque = bytearray(0 if bg[i] else 1 for i in range(w * h))
    drop_small_components(opaque, w, h)

    # Rows of poses
    row_counts = [sum(opaque[y * w : (y + 1) * w]) for y in range(h)]
    bands = segments(row_counts, BAND_GAP)
    bands = [b for b in bands if b[1] - b[0] > 40]
    if len(bands) != len(EXPECTED_ROWS):
        raise SystemExit(f'expected {len(EXPECTED_ROWS)} rows of poses, found {len(bands)}: {bands}')

    # Frames per row: bounding boxes in source px
    rows: list[list[tuple[int, int, int, int]]] = []
    for (y0, y1), expected in zip(bands, EXPECTED_ROWS):
        col_counts = [sum(opaque[y * w + x] for y in range(y0, y1 + 1)) for x in range(w)]
        cols = [s for s in segments(col_counts, FRAME_GAP) if s[1] - s[0] > 20]
        if not cols:
            raise SystemExit(f'row at y={y0}: no frames found')
        if len(cols) < expected:
            # Short row (e.g. jump drawn with 3 poses): repeat the last pose.
            print(f'row at y={y0}: {len(cols)}/{expected} frames, repeating the last one')
            cols = cols + [cols[-1]] * (expected - len(cols))
        cols = force_count(cols, expected)
        boxes = []
        for x0, x1 in cols:
            ys = [y for y in range(y0, y1 + 1) if any(opaque[y * w + x] for x in range(x0, x1 + 1))]
            boxes.append((x0, ys[0], x1 + 1, ys[-1] + 1))
        rows.append(boxes)

    # Clean RGBA source (background → transparent)
    clean = src.copy()
    alpha = Image.frombytes('L', (w, h), bytes(255 if o else 0 for o in opaque))
    clean.putalpha(alpha)

    # Scale so the standing (idle) pose is --height game px tall
    idle_h = max(b[3] - b[1] for b in rows[0])
    scale = args.height / idle_h

    crops = [[clean.crop(b) for b in row] for row in rows]
    scaled = [
        [c.resize((max(1, round(c.width * scale)), max(1, round(c.height * scale))), Image.Resampling.BOX) for c in row]
        for row in crops
    ]
    # Hard alpha edges: crisp pixel-art silhouette, no halo
    for row in scaled:
        for i, im in enumerate(row):
            a = im.getchannel('A').point(lambda v: 255 if v >= 110 else 0)
            im.putalpha(a)
            row[i] = im

    pad = 2
    fw = max(im.width for row in scaled for im in row) + pad * 2
    fh = max(im.height for row in scaled for im in row) + pad
    cols_max = max(EXPECTED_ROWS)
    sheet = Image.new('RGBA', (fw * cols_max, fh * len(EXPECTED_ROWS)), (0, 0, 0, 0))
    for r, row in enumerate(scaled):
        for c, im in enumerate(row):
            # Feet on the bottom edge, horizontally centered.
            x = c * fw + (fw - im.width) // 2
            y = r * fh + (fh - im.height)
            sheet.alpha_composite(im, (x, y))

    if args.name.startswith('hero'):
        # hero = gameplay sheet; hero_hd = high-res sheet for menus/UI.
        out_png = ROOT / f'assets/sprites/{args.name}.png'
        out_meta = ROOT / f'src/game/sprites/{args.name}.meta.json'
    else:
        out_png = ROOT / f'assets/sprites/outfits/{args.name}.png'
        out_meta = ROOT / f'src/game/sprites/outfits/{args.name}.meta.json'
    out_png.parent.mkdir(parents=True, exist_ok=True)
    out_meta.parent.mkdir(parents=True, exist_ok=True)
    # 256-colour palette, no dither: visually identical for pixel art, ~5× smaller.
    sheet.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(out_png, optimize=True)
    meta = {
        'frameWidth': fw,
        'frameHeight': fh,
        'sheetWidth': sheet.width,
        'sheetHeight': sheet.height,
        'rows': EXPECTED_ROWS,
        # Sheet is already at game resolution: draw 1:1 in world px.
        'scale': 1,
    }
    out_meta.write_text(json.dumps(meta, indent=2) + '\n')
    print(f'wrote {out_png.relative_to(ROOT)} ({sheet.width}×{sheet.height}, frame {fw}×{fh}, scale {scale:.4f})')
    print(f'wrote {out_meta.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
