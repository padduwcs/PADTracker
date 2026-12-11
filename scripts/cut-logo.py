"""Cut the PADTracker brand pieces out of the logo sheet (docs/brand/logo-sheet.png).

  python scripts/cut-logo.py docs/brand/logo-sheet.png

Writes:
  public/icon.png              256 px teal app icon (window, taskbar)
  build/icon.ico               the same at 16-256 px for the installer and the .exe
  build/icon.png               1024 px macOS icon, from which electron-builder makes the .icns
  public/brand/tile.png        160 px cream tile with the otter and clock (sidebar)
  public/brand/wordmark.png    "PADTracker" with transparent background, recoloured for
                               the dark-teal sidebar: PAD mint, Tracker cream
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

root = Path(__file__).resolve().parent.parent
sheet = Image.open(sys.argv[1]).convert('RGB')
px = np.asarray(sheet).astype(float)
BG = np.array([247.0, 243.0, 238.0])


def rounded_mask(w, h, r, scale=4):
    """Anti-aliased rounded-rectangle alpha (supersampled)."""
    W, H, R = w * scale, h * scale, r * scale
    y, x = np.mgrid[0:H, 0:W] + 0.5
    cx = np.clip(x, R, W - R)
    cy = np.clip(y, R, H - R)
    inside = (x - cx) ** 2 + (y - cy) ** 2 <= R * R
    return inside.reshape(h, scale, w, scale).mean((1, 3))


def tile(box, radius_ratio, size):
    x0, y0, x1, y1 = box
    crop = sheet.crop(box)
    w, h = crop.size
    alpha = rounded_mask(w, h, min(w, h) * radius_ratio)
    rgba = np.dstack([np.asarray(crop).astype(float), alpha * 255]).astype(np.uint8)
    img = Image.fromarray(rgba, 'RGBA')
    side = max(w, h)
    square = Image.new('RGBA', (side, side))
    square.paste(img, ((side - w) // 2, (side - h) // 2))
    return square.resize((size, size), Image.LANCZOS)


# Boxes measured on the sheet: 1-2 px inside each tile's edge so its bevel stays.
app = tile((112, 516, 349, 747), 0.22, 256)
app.save(root / 'public/icon.png')
app.save(root / 'build/icon.ico', sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])

# macOS draws every app icon on a 1024 px canvas: an 824 px rounded tile in the middle and
# a soft shadow below it, so the otter sits at the same size as other apps in the Dock.
mac_tile = tile((112, 516, 349, 747), 0.225, 824)
shadow_alpha = Image.new('L', (1024, 1024))
shadow_alpha.paste(mac_tile.getchannel('A'), (100, 112))
shadow_alpha = shadow_alpha.filter(ImageFilter.GaussianBlur(14)).point(lambda a: a * 0.3)
mac_icon = Image.new('RGBA', (1024, 1024), (8, 30, 34, 0))
mac_icon.putalpha(shadow_alpha)
mac_icon.alpha_composite(mac_tile, (100, 100))
mac_icon.save(root / 'build/icon.png')
out = root / 'public/brand'
out.mkdir(exist_ok=True)
tile((458, 522, 676, 745), 0.22, 160).save(out / 'tile.png')

# Wordmark: every pixel is the card mixed with one ink (teal, dark grey or the orange
# sparkle); alpha is how far it sits from the card towards that ink.
x0, y0, x1, y1 = 612, 176, 1344, 300
crop = px[y0:y1, x0:x1]
diff = crop - BG
teal = (crop[..., 1] - crop[..., 0]) > 18
orange = ((crop[..., 0] - crop[..., 2]) > 45) & ~teal
inks = {
    'teal': np.median(crop[teal & (np.abs(diff).sum(-1) > 200)], axis=0),
    'orange': np.median(crop[orange & (np.abs(diff).sum(-1) > 150)], axis=0),
}
dark_core = (~teal & ~orange) & (np.abs(diff).sum(-1) > 400)
inks['dark'] = np.median(crop[dark_core], axis=0)
kind = np.where(teal, 'teal', np.where(orange, 'orange', 'dark'))
alpha = np.zeros(crop.shape[:2])
for name, ink in inks.items():
    m = kind == name
    span = ink - BG
    a = (diff * span).sum(-1) / (span**2).sum()
    alpha[m] = np.clip(a[m], 0, 1)
alpha[alpha < 0.04] = 0
recolour = {
    'teal': np.array([150, 214, 199]),
    'dark': np.array([246, 241, 233]),
    'orange': np.array([244, 164, 104]),
}
rgb = np.zeros_like(crop)
for name, colour in recolour.items():
    rgb[kind == name] = colour
word = Image.fromarray(np.dstack([rgb, alpha * 255]).round().astype(np.uint8), 'RGBA')
word = word.crop(word.getbbox())
word.resize((480, round(480 * word.height / word.width)), Image.LANCZOS).save(out / 'wordmark.png')
print('inks', {k: v.round() for k, v in inks.items()}, 'wordmark', word.size)
