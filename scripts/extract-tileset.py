#!/usr/bin/env python3
"""
Cut the forest tileset sheet (assets/sprites/detail-game.png) into sprites.

    python3 scripts/extract-tileset.py

The sheet is pixel art on a light grey-green grid. For every named box we
flood-fill the background from the box border (so light pixels INSIDE an
object, like white flowers, survive), clear a 1px pale fringe, trim to the
object and save a transparent PNG to assets/tiles/<name>.png.

Everything is packed into ONE atlas (assets/tiles/atlas.png) so a whole
level draws with a single Skia <Atlas> call. src/game/tileAtlas.json holds
each sprite's rect and, for tiles/islands, the row where the solid body
starts (grass blades poke above it). Ground tiles are normalized to a
125x125 body and their edges extruded into the padding (no seams).
"""
import json
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHEET = ROOT / 'assets/sprites/detail-game.png'
OUT = ROOT / 'assets/tiles'
META = ROOT / 'src/game/tileAtlas.json'
TILE = 125
ATLAS_W = 2048
PAD = 6
# HUD/collectible icons now come from the UI sheet (scripts/extract-ui.py).
SEPARATE: set = set()

# Boxes in the 2576-px-wide preview coordinates (scaled to the real sheet below).
BOXES = {
    # Ground: grass-top row, soil row (left edge / two middles / right edge)
    'top_l': (98, 240, 205, 395), 'top_m1': (218, 240, 350, 395),
    'top_m2': (360, 228, 495, 395), 'top_r': (505, 240, 612, 395),
    'fill_l': (103, 412, 205, 545), 'fill_m1': (218, 412, 350, 545),
    'fill_m2': (360, 412, 495, 545), 'fill_r': (505, 412, 610, 545),
    # Floating islands
    'isl_s': (95, 830, 340, 1050), 'isl_m': (395, 830, 795, 1100),
    'isl_l': (80, 1075, 490, 1395), 'isl_xl': (535, 1080, 1255, 1360),
    # Hazards / props
    'spikes_a': (1968, 645, 2092, 728), 'spikes_b': (2100, 645, 2222, 728),
    'flag': (2262, 80, 2475, 480), 'lantern': (2390, 595, 2490, 730),
    'lamp_post': (2250, 515, 2375, 728), 'sign_arrow': (2125, 515, 2215, 605),
    'sign_warn': (2115, 355, 2215, 475), 'crate': (1980, 505, 2090, 605),
    # Plants & rocks
    'bush': (1300, 770, 1515, 975), 'fern_a': (1540, 770, 1650, 860), 'fern_b': (1540, 895, 1650, 980),
    'grass_a': (1665, 770, 1765, 860), 'grass_b': (1665, 895, 1765, 980),
    'flowers_y': (1785, 775, 1875, 860), 'flowers_w': (1900, 775, 1985, 860),
    'daisies': (1785, 885, 1880, 980), 'flowers_r': (1895, 895, 1990, 980),
    'pine_s': (1280, 1170, 1415, 1370), 'pine': (1415, 1060, 1585, 1370), 'oak': (1592, 1015, 1780, 1370),
    'rock_moss': (1785, 1255, 1985, 1370), 'mushrooms': (1905, 1175, 1985, 1225),
    # Collectibles / HUD
    'coin': (2020, 1005, 2115, 1105), 'star': (2010, 1130, 2120, 1235), 'heart': (2015, 1265, 2110, 1350),
}
# Islands: vine loops trap background pockets the border flood can't reach,
# so remove background-colored pixels everywhere (islands have no pale parts).
GLOBAL_BG = {'isl_s', 'isl_m', 'isl_l', 'isl_xl'}
# Lanterns: their soft glow halo is pale yellow; flood it away with a looser test.
GLOW = {'lantern', 'lamp_post'}
BODY_ROW = {'top_l', 'top_m1', 'top_m2', 'top_r', 'isl_s', 'isl_m', 'isl_l', 'isl_xl'}


def is_bg(px):
    r, g, b = px[:3]
    return min(r, g, b) > 150 and max(r, g, b) - min(r, g, b) < 28 and g >= r - 4


def is_pale(px):
    r, g, b = px[:3]
    return min(r, g, b) > 135 and max(r, g, b) - min(r, g, b) < 40


def is_glow(px):
    r, g, b = px[:3]
    return min(r, g, b) > 140 and max(r, g, b) - min(r, g, b) < 75


def cut(sheet, box, name=''):
    sx = sheet.width / 2576
    l, t, r, b = (round(v * sx) for v in box)
    im = sheet.crop((l, t, r, b)).convert('RGBA')
    w, h = im.size
    px = im.load()
    test = is_glow if name in GLOW else is_bg
    seen = [[False] * w for _ in range(h)]
    q = deque()
    for x in range(w):
        q.extend([(x, 0), (x, h - 1)])
    for y in range(h):
        q.extend([(0, y), (w - 1, y)])
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y][x] or not test(px[x, y]):
            continue
        seen[y][x] = True
        px[x, y] = (0, 0, 0, 0)
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    if name in GLOBAL_BG:
        for y in range(h):
            for x in range(w):
                if px[x, y][3] and is_bg(px[x, y]):
                    px[x, y] = (0, 0, 0, 0)
    # Fringe: pale pixels touching transparency are leftover background blend.
    for _ in range(2):
        clear = []
        for y in range(h):
            for x in range(w):
                if px[x, y][3] and is_pale(px[x, y]):
                    if any(0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] == 0
                           for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        clear.append((x, y))
        for x, y in clear:
            px[x, y] = (0, 0, 0, 0)
    bbox = im.getbbox()
    return im.crop(bbox) if bbox else im


def body_row(im):
    """First row whose opaque span covers most of the width (top of the solid body)."""
    w, h = im.size
    a = im.getchannel('A').load()
    for y in range(h):
        if sum(1 for x in range(w) if a[x, y]) > w * 0.8:
            return y
    return 0


def normalize(name, im):
    """Ground tiles → exactly TILE wide with a TILE-tall body (blades on top)."""
    if name.startswith('fill_'):
        return im.resize((TILE, TILE), Image.LANCZOS), None
    if name.startswith('top_'):
        b = body_row(im)
        new_h = round(im.height * TILE / (im.height - b))
        return im.resize((TILE, new_h), Image.LANCZOS), new_h - TILE
    return im, (body_row(im) if name in BODY_ROW else None)


def extrude(atlas, im, x, y):
    """Repeat the outermost pixels into the padding so filtering never pulls in transparency."""
    w, h = im.size
    for d in range(1, PAD // 2 + 1):
        atlas.paste(im.crop((0, 0, 1, h)), (x - d, y))
        atlas.paste(im.crop((w - 1, 0, w, h)), (x + w - 1 + d, y))
    row_top = atlas.crop((x - PAD // 2, y, x + w + PAD // 2, y + 1))
    row_bot = atlas.crop((x - PAD // 2, y + h - 1, x + w + PAD // 2, y + h))
    for d in range(1, PAD // 2 + 1):
        atlas.paste(row_top, (x - PAD // 2, y - d))
        atlas.paste(row_bot, (x - PAD // 2, y + h - 1 + d))


def main():
    sheet = Image.open(SHEET).convert('RGB')
    OUT.mkdir(parents=True, exist_ok=True)
    sprites = {}
    for name, box in BOXES.items():
        im, body = normalize(name, cut(sheet, box, name))
        sprites[name] = (im, body)
        if name in SEPARATE:
            im.save(OUT / f'{name}.png', optimize=True)

    # Shelf-pack, tallest first.
    order = sorted(sprites, key=lambda n: -sprites[n][0].height)
    x = y = PAD
    shelf = 0
    rects = {}
    for name in order:
        im = sprites[name][0]
        if x + im.width + PAD > ATLAS_W:
            x, y, shelf = PAD, y + shelf + PAD, 0
        rects[name] = (x, y)
        x += im.width + PAD
        shelf = max(shelf, im.height)
    atlas = Image.new('RGBA', (ATLAS_W, y + shelf + PAD), (0, 0, 0, 0))
    meta = {}
    for name, (ax, ay) in rects.items():
        im, body = sprites[name]
        atlas.paste(im, (ax, ay))
        if name.startswith(('top_', 'fill_')):
            extrude(atlas, im, ax, ay)
        meta[name] = {'x': ax, 'y': ay, 'w': im.width, 'h': im.height, **({'body': body} if body is not None else {})}
        print(f'{name:12s} {im.width:4d}x{im.height:<4d} body={body}')
    # 256-color palette: ~4x smaller, no visible loss on pixel art.
    atlas.quantize(256, method=Image.Quantize.FASTOCTREE).save(OUT / 'atlas.png', optimize=True)
    META.write_text(json.dumps(meta, indent=1) + '\n')
    print('atlas', atlas.size)


if __name__ == '__main__':
    main()
