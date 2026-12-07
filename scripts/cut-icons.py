"""Cut the 8 library icons out of the reference art onto transparent backgrounds.

  python scripts/cut-icons.py public/art/padtracker-reference.png public/art/icons preview.png

Card, glow and contact shadow share the card's hue, so they are told apart from the icon by
hue (by distance alone for the cream cup), flood-filled from the crop's border. The outline
is smoothed on a 4x upsampled crop and pulled in slightly, edge pixels take the colour from
just inside the icon, and the result is saved at 2x. The shadow is drawn by CSS instead, so
the icons have no light or dark fringe on either theme.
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
# How much bluer than the card a shadow may be: the note's shadow picks up its blue.
SHADOW_BLUE = {'music': 0.06}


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


SCALE = 4  # work on a 4x upsampled crop so the outline can be smoothed below 1 px
OUT = 2  # saved at 2x the art's size: sharp at 125-150 % display scaling


def shift_max(m, r):
    """Binary dilation by a disc of radius r (pixels)."""
    out = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dy * dy + dx * dx <= r * r:
                out |= np.roll(np.roll(m, dy, 0), dx, 1)
    return out


def erode(m, r):
    return ~shift_max(~m, r)


def box_blur(a, r):
    k = 2 * r + 1
    p = np.pad(a, r, mode='edge')
    c = p.cumsum(0)
    c = np.vstack([c[k - 1 : k], c[k:] - c[:-k]])
    c = c.cumsum(1)
    return np.hstack([c[:, k - 1 : k], c[:, k:] - c[:, :-k]]) / (k * k)


tiles = []
for name, (x, y, w, h) in sprites.items():
    small = src[y - PAD : y + h + PAD, x - PAD : x + w + PAD]
    border = np.concatenate([small[0], small[-1], small[:, 0], small[:, -1]])
    bg = np.median(border, axis=0)
    img = Image.fromarray(small.astype(np.uint8))
    crop = np.asarray(img.resize((img.width * SCALE, img.height * SCALE), Image.BICUBIC)).astype(float)
    dist = np.sqrt(((crop - bg) ** 2).sum(-1))
    near = NEAR_FOR.get(name, NEAR)
    lum = crop @ [0.299, 0.587, 0.114]
    bg_lum = bg @ [0.299, 0.587, 0.114]
    ratio = lum / bg_lum
    # Card, its glow and its contact shadow have the card's colour at another brightness:
    # compare brightness-normalised colour, which keeps pale bluish or pink highlights.
    chroma = crop / np.maximum(lum, 1)[..., None]
    card_chroma = bg / bg_lum
    # Highlights and glow must match the card's colour closely. A shadow may be warmer
    # (more red, less blue) but keeps its green: bluish greys and pinks stay icon.
    d = chroma - card_chroma
    off = np.abs(d).max(-1)
    shadow_tint = (off < 0.08) & (np.abs(d[..., 1]) < 0.025) & (d[..., 2] < SHADOW_BLUE.get(name, 0.01)) & (ratio < 0.985)
    same_hue = (off < 0.03) | shadow_tint
    if name not in LIGHT_ICONS:
        near_bg = (dist < near) | (same_hue & (ratio > 0.55) & (ratio < 1.1))
        icon = largest_components(~flood(near_bg), keep_ratio=0.15)
    else:
        # A cream icon on a cream card: take everything clearly off the card colour (its
        # outline and shading), close small gaps and fill it, then drop the contact shadow:
        # whatever lies below the dark outline at the bottom of each column.
        strong = dist > 14
        shape = erode(shift_max(strong, 2 * SCALE), 2 * SCALE)
        shape = ~flood(~shape)
        dark = ratio < 0.82
        rows = np.arange(shape.shape[0])[:, None]
        bottom = np.where(dark.any(0), dark.shape[0] - 1 - np.argmax(dark[::-1], 0), -1)
        below = (rows > bottom[None, :] + SCALE) & (bottom[None, :] >= 0)
        icon = largest_components(shape & ~below, keep_ratio=0.15)
    # Smooth the outline: drop spurs and notches thinner than ~half an art pixel, then pull
    # it in a little so no card-coloured fringe is left (more for the cream cup, whose
    # edge colour cannot be told from the card).
    icon = erode(shift_max(icon, 2), 2)
    icon = shift_max(erode(icon, 2), 2)
    icon = erode(icon, 2)
    soft = np.clip((box_blur(icon.astype(float), 2) - 0.5) * 2 + 0.5, 0, 1)
    # Colours: the art's own inside the shape; at the edge, the nearest colour well inside,
    # so anti-aliased edge pixels carry no card colour.
    core = erode(icon, 3)
    rgb = np.zeros_like(crop)
    rgb[core] = crop[core]
    filled = core.copy()
    for _ in range(12):
        ring = shift_max(filled, 1) & ~filled
        if not ring.any():
            break
        acc = np.zeros_like(crop)
        cnt = np.zeros(dist.shape)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            m = np.roll(np.roll(filled, dy, 0), dx, 1)
            acc += np.roll(np.roll(rgb, dy, 0), dx, 1) * m[..., None]
            cnt += m
        rgb[ring] = acc[ring] / np.maximum(cnt[ring], 1)[:, None]
        filled |= ring
    rgba = Image.fromarray(np.dstack([rgb, soft * 255]).round().astype(np.uint8), 'RGBA')
    out = rgba.resize((small.shape[1] * OUT, small.shape[0] * OUT), Image.LANCZOS)
    out = out.crop(out.getbbox())
    out.save(out_dir / f'{name}.png')
    tiles.append(out)

# Preview: as shown in a library card at 125 % scaling (~85 px tall), on the light and the
# dark panel, then enlarged 2x so edges can be checked.
H = 85
cells = []
for colour in ((243, 238, 233), (44, 59, 61)):
    row = Image.new('RGB', (len(tiles) * 120 + 10, H + 20), colour)
    for i, t in enumerate(tiles):
        r = t.resize((round(t.width * H / max(t.height, t.width * 0.88)), round(t.height * H / max(t.height, t.width * 0.88))), Image.LANCZOS)
        row.paste(r, (10 + i * 120, 10), r)
    cells.append(row)
sheet = Image.new('RGB', (cells[0].width, cells[0].height * 2))
sheet.paste(cells[0], (0, 0))
sheet.paste(cells[1], (0, cells[0].height))
sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST).save(preview)
print('ok', [t.size for t in tiles])
