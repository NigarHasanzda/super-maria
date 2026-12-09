#!/usr/bin/env python3
"""
Cut the home/UI sheet (assets/sprites/detail-home.png) into PNGs.

    python3 scripts/extract-ui.py

Uses the same background removal as scripts/extract-tileset.py and writes
assets/ui/<name>.png (transparent, trimmed). Large pieces are scaled down so
the app doesn't load more pixels than it ever shows.
"""
import importlib.util
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHEET = ROOT / 'assets/sprites/detail-home.png'
OUT = ROOT / 'assets/ui'

spec = importlib.util.spec_from_file_location('tileset', ROOT / 'scripts/extract-tileset.py')
tileset = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tileset)

# Boxes in the 2576-px-wide preview coordinates (scaled to the real sheet).
BOXES = {
    'chest_closed': (135, 375, 615, 865),
    'chest_open': (695, 285, 1215, 875),
    'coin': (135, 960, 350, 1170),
    'star': (405, 945, 655, 1180),
    'heart': (705, 960, 930, 1175),
    'potion': (1005, 940, 1185, 1185),
    'card_forest_hoodie': (1315, 430, 1685, 1030),
    'card_adventurer': (1710, 430, 2085, 1030),
    'card_winter_jacket': (2105, 430, 2480, 1030),
}
MAX_SIDE = 320
# Icons used small: drop detached sparkles so the shape stays centered.
LARGEST_ONLY = {'star'}


def largest_component(im):
    w, h = im.size
    a = im.getchannel('A').load()
    seen = set()
    best = []
    for y in range(h):
        for x in range(w):
            if a[x, y] and (x, y) not in seen:
                comp, stack = [], [(x, y)]
                seen.add((x, y))
                while stack:
                    cx, cy = stack.pop()
                    comp.append((cx, cy))
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and a[nx, ny] and (nx, ny) not in seen:
                            seen.add((nx, ny))
                            stack.append((nx, ny))
                if len(comp) > len(best):
                    best = comp
    keep = set(best)
    px = im.load()
    for y in range(h):
        for x in range(w):
            if (x, y) not in keep:
                px[x, y] = (0, 0, 0, 0)
    return im.crop(im.getbbox())


def main():
    sheet = Image.open(SHEET).convert('RGB')
    OUT.mkdir(parents=True, exist_ok=True)
    for name, box in BOXES.items():
        im = tileset.cut(sheet, box, name)
        if name in LARGEST_ONLY:
            im = largest_component(im)
        if max(im.size) > MAX_SIDE:
            f = MAX_SIDE / max(im.size)
            im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
        im.save(OUT / f'{name}.png', optimize=True)
        print(f'{name:22s} {im.width}x{im.height}')


if __name__ == '__main__':
    main()
