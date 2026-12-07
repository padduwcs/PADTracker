"""Cut the 8 library icons out of the reference art onto transparent backgrounds.

Background = pixels connected to the crop border whose colour is close to the cream card
colour (flood fill), so light parts *inside* an icon (cup, screen glare) stay opaque.
Edge pixels take the colour of the icon just inside them, with alpha for how far they
sit from the card colour towards it; the soft
contact shadow is kept as a translucent dark shadow so it reads on light and dark panels.
"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

src_path, out_dir, preview = sys.argv[1], Path(sys.argv[2]), sys.argv[3]
out_dir.mkdir(parents=True, exist_ok=True)
src = np.asarray(Image.open(src_path).convert('RGB')).astype(float)
sprites = {
    'laptop': (1020, 110, 56, 52),
    'book-red': (1144, 110, 58, 52),
    'book-orange': (1267, 110, 58, 52),
    'dumbbell': (1394, 110, 62, 52),
    'lotus': (1016, 236, 64, 46),
    'palette': (1146, 237, 58, 46),
    'music': (1269, 237, 58, 47),
    'coffee': (1396, 239, 61, 45),
}
PAD = 3
NEAR = 26.0  # colour distance still counted as card background
EDGE = 70.0  # distance at which an edge pixel is fully the icon
# The cup is nearly the card's colour: a tighter threshold keeps the fill out of its body.
NEAR_FOR = {'coffee': 9.0}
LIGHT_ICONS = {'coffee'}
CARD_HUE = 0.998  # cosine between a pixel's colour and the card's: above it, same hue


def flood(near):
    h, w = near.shape
    seen = np.zeros_like(near, dtype=bool)
    q = deque()
    for y in range(h):
        for x in (0, w - 1):
            if near[y, x] and not seen[y, x]:
                seen[y, x] = True
                q.append((y, x))
    for x in range(w):
        for y in (0, h - 1):
            if near[y, x] and not seen[y, x]:
                seen[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and near[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                q.append((ny, nx))
    return seen


def largest_components(mask, keep_ratio=0.08):
    """Drop specks (bits of neighbouring UI) that are not part of the icon."""
    h, w = mask.shape
    label = np.zeros((h, w), int)
    sizes = [0]
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not label[y, x]:
                n = len(sizes)
                label[y, x] = n
                q, size = deque([(y, x)]), 0
                while q:
                    cy, cx = q.popleft()
                    size += 1
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not label[ny, nx]:
                                label[ny, nx] = n
                                q.append((ny, nx))
                sizes.append(size)
    big = max(sizes)
    keep = {i for i, s in enumerate(sizes) if i and s >= big * keep_ratio}
    return np.isin(label, list(keep))


def grow(m):
    g = m.copy()
    g[1:, :] |= m[:-1, :]
    g[:-1, :] |= m[1:, :]
    g[:, 1:] |= m[:, :-1]
    g[:, :-1] |= m[:, 1:]
    return g


tiles = []
for name, (x, y, w, h) in sprites.items():
    crop = src[y - PAD : y + h + PAD, x - PAD : x + w + PAD]
    border = np.concatenate([crop[0], crop[-1], crop[:, 0], crop[:, -1]])
    bg = np.median(border, axis=0)
    dist = np.sqrt(((crop - bg) ** 2).sum(-1))
    near = NEAR_FOR.get(name, NEAR)
    lum = crop @ [0.299, 0.587, 0.114]
    bg_lum = bg @ [0.299, 0.587, 0.114]
    near_bg = dist < near
    ratio = lum / bg_lum
    # Card, its glow and its shadow all have the card's hue: only the brightness differs.
    cos = (crop @ bg) / np.maximum(np.linalg.norm(crop, axis=-1) * np.linalg.norm(bg), 1)
    if name not in LIGHT_ICONS:
        near_bg |= (cos > CARD_HUE) & (ratio > 0.55) & (ratio < 1.1)
    background = flood(near_bg)
    icon = largest_components(~background)
    if name in LIGHT_ICONS:
        # Colour cannot tell this icon from the card, so the fill stops a little outside its
        # edge: pull the outline in by 2 px, which also drops the pale ring around it.
        icon &= ~grow(grow(~icon))
    background = ~icon

    alpha = np.zeros(dist.shape)
    rgb = np.zeros_like(crop)
    # Icon pixels: fully opaque inside, partial on the anti-aliased rim (2 px deep).

    # Solid core: well inside the icon, or clearly not card coloured.
    edge = background
    for _ in range(3):
        edge = grow(edge)
    core = icon & (~edge | (dist > 90))
    # Each edge pixel takes the colour of the nearest core pixel...
    rgb[core] = crop[core]
    filled = core.copy()
    for _ in range(8):
        ring = grow(filled) & icon & ~filled
        if not ring.any():
            break
        acc = np.zeros_like(crop)
        cnt = np.zeros(dist.shape)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            src_m = np.roll(np.roll(filled, dy, 0), dx, 1)
            src_c = np.roll(np.roll(rgb, dy, 0), dx, 1)
            acc += src_c * src_m[..., None]
            cnt += src_m
        rgb[ring] = acc[ring] / np.maximum(cnt[ring], 1)[:, None]
        filled |= ring
    # ...and is that colour mixed with the card: its alpha is how far it sits from the card
    # towards it. Pale edge pixels so become see-through instead of a light outline.
    toward = rgb - bg
    span = (toward**2).sum(-1)
    proj = ((crop - bg) * toward).sum(-1) / np.maximum(span, 1)
    fallback = np.clip((dist - near * 0.5) / (EDGE - near * 0.5), 0.0, 1.0)
    a_edge = np.where(span > 40**2, np.clip(proj, 0.0, 1.0), fallback)
    if name in LIGHT_ICONS:
        # A cream icon on a cream card: its lighter edge pixels are highlights, keep them.
        outer = icon & grow(background)
        a_edge = np.where(outer, 0.55, 1.0)
        rgb[icon & ~core] = crop[icon & ~core]
    alpha[core] = 1.0
    alpha[icon & ~core] = a_edge[icon & ~core]
    # Contact shadow: card pixels darker than the card are the card under a dark shadow,
    # card * (1 - a), so a = 1 - brightness ratio; drawn as near-black so it also reads on
    # the dark theme (a brown shadow would be lighter than that panel and look like a glow).
    near_icon = icon
    for _ in range(5):
        near_icon = grow(near_icon)
    shade = np.clip(1 - ratio - 0.02, 0, 0.3)
    shadow = background & near_icon & (shade > 0.01)
    alpha[shadow] = shade[shadow]
    rgb[shadow] = (20, 14, 10)

    out = np.dstack([rgb, alpha * 255]).round().astype(np.uint8)
    img = Image.fromarray(out, 'RGBA')
    img.save(out_dir / f'{name}.png')
    tiles.append(img)

# Preview: each icon at 3x on the light and the dark panel colours.
scale = 3
cell_w = max(t.width for t in tiles) * scale + 16
cell_h = max(t.height for t in tiles) * scale + 16
sheet = Image.new('RGB', (cell_w * len(tiles), cell_h * 2))
for row, colour in enumerate(((243, 238, 233), (44, 58, 60))):
    for i, t in enumerate(tiles):
        cell = Image.new('RGB', (cell_w, cell_h), colour)
        big = t.resize((t.width * scale, t.height * scale), Image.LANCZOS)
        cell.paste(big, (8, 8), big)
        sheet.paste(cell, (i * cell_w, row * cell_h))
sheet.save(preview)
small = Image.new('RGB', (len(tiles) * 50 + 10, 60), (44, 58, 60))
for i, t in enumerate(tiles):
    r = t.resize((int(t.width * 0.6), int(t.height * 0.6)), Image.LANCZOS)
    small.paste(r, (10 + i * 50, 15), r)
small = small.resize((small.width * 2, small.height * 2), Image.NEAREST)
small.save(preview.replace('.png', '-actual.png'))
print('ok', [t.size for t in tiles])
