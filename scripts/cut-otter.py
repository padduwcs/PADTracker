"""Cut the otter mascot out of the reference art as layered, transparent sprites.

  python scripts/cut-otter.py docs/art/padtracker-reference.png public/art/otter <preview.png>

Writes, at 3x the art's pixel size so they stay sharp when the pet is enlarged:

  pet-body.png   body, paws and tail of the desktop-pet otter (bottom centre of the art)
  pet-head.png   its head with the headphones, drawn *behind* the body layer so the head can
                 bob and tilt without opening a gap: its lower edge hides behind the paws
  hero.png       the otter-at-the-laptop scene of the focus card, without the baked-in
                 text and buttons of the design

The background around the pet otter is a smooth gradient, so it is found by growing a region
from the crop's border: a step is taken only to a neighbour of nearly the same colour, and
never into warm (fur) pixels. The cushion under the otter is excluded by colour. The outline
is smoothed on a 4x upsampled mask; edge pixels take their colour from just inside the shape,
so no background fringe shows on light or dark desktops.
"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src_path, out_dir = sys.argv[1], Path(sys.argv[2])
preview = sys.argv[3] if len(sys.argv) > 3 else None
out_dir.mkdir(parents=True, exist_ok=True)
art = Image.open(src_path).convert('RGB')

# Pet otter crop (art pixels).
X0, Y0, X1, Y1 = 896, 742, 1136, 868
SCALE = 4  # mask work scale
OUT = 3  # saved scale


def region_grow(img, step, blocked):
    """Pixels reachable from the border through small colour steps, avoiding `blocked`."""
    h, w, _ = img.shape
    seen = np.zeros((h, w), bool)
    q = deque()
    for y in range(h):
        for x in range(w):
            if (y in (0, h - 1) or x in (0, w - 1)) and not blocked[y, x]:
                seen[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        c = img[y, x]
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx] and not blocked[ny, nx]:
                if np.abs(img[ny, nx] - c).max() < step:
                    seen[ny, nx] = True
                    q.append((ny, nx))
    return seen


def components(mask):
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
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not label[ny, nx]:
                            label[ny, nx] = n
                            q.append((ny, nx))
                sizes.append(size)
    return label, sizes


def largest(mask):
    label, sizes = components(mask)
    if len(sizes) < 2:
        return mask
    return label == int(np.argmax(sizes))


def fill_holes(mask):
    outside = region_grow(np.dstack([mask.astype(float)] * 3) * 255, 1, mask)
    return ~outside


def dilate(m, r):
    out = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dy * dy + dx * dx <= r * r:
                out |= np.roll(np.roll(m, dy, 0), dx, 1)
    return out


def erode(m, r):
    return ~dilate(~m, r)


def box_blur(a, r):
    k = 2 * r + 1
    p = np.pad(a, r, mode='edge')
    c = p.cumsum(0)
    c = np.vstack([c[k - 1 : k], c[k:] - c[:-k]])
    c = c.cumsum(1)
    return np.hstack([c[:, k - 1 : k], c[:, k:] - c[:, :-k]]) / (k * k)


def bleed(rgb, core, rounds=16):
    """Extend the colours of `core` outwards so edge pixels carry no background colour."""
    rgb = np.where(core[..., None], rgb, 0)
    filled = core.copy()
    for _ in range(rounds):
        ring = dilate(filled, 1) & ~filled
        if not ring.any():
            break
        acc = np.zeros_like(rgb)
        cnt = np.zeros(core.shape)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            m = np.roll(np.roll(filled, dy, 0), dx, 1)
            acc += np.roll(np.roll(rgb, dy, 0), dx, 1) * m[..., None]
            cnt += m
        rgb[ring] = acc[ring] / np.maximum(cnt[ring], 1)[:, None]
        filled |= ring
    return rgb


def sprite(rgb, alpha, name, box):
    """Save `rgb` (at SCALE) with `alpha` as an RGBA sprite at OUT scale, cropped to `box`.

    Every layer of one otter shares the same box, so the layers stack by position alone."""
    colour = bleed(rgb.copy(), alpha > 0.97)
    rgba = Image.fromarray(np.dstack([colour, alpha * 255]).round().clip(0, 255).astype(np.uint8))
    x0, y0, x1, y1 = box
    rgba = rgba.crop((x0, y0, x1, y1))
    out = rgba.resize(((x1 - x0) * OUT // SCALE, (y1 - y0) * OUT // SCALE), Image.LANCZOS)
    r, g, b, a = out.split()
    sharp = Image.merge('RGB', (r, g, b)).filter(ImageFilter.UnsharpMask(radius=1.4, percent=60, threshold=1))
    out = Image.merge('RGBA', (*sharp.split(), a))
    out.save(out_dir / f'{name}.png', optimize=True)
    return out


# ---- Pet otter -------------------------------------------------------------------------
# The outline, traced on the art at 9x (art pixels). Clockwise from the left end of the
# cushion; the bottom edge follows the cushion's top, which the CSS cushion covers again.
OUTLINE = [
    (921, 846), (923, 838), (926, 829), (931, 822), (938, 817), (945, 815), (944, 810),
    (943, 800), (944, 790), (946, 785), (949, 780), (953, 775), (958, 771), (965, 768),
    (972, 766), (976, 762), (982, 758), (990, 754), (1000, 750.5), (1010, 748.5),
    (1020, 749), (1030, 751), (1040, 754), (1050, 758), (1058, 763), (1065, 768),
    (1071, 774), (1076, 780), (1080, 786), (1083, 793), (1088, 797), (1092, 802),
    (1094.5, 810), (1094.5, 820), (1093, 830), (1091, 834), (1100, 834), (1110, 838),
    (1118, 843), (1124, 850), (1128, 858), (1131, 868), (1110, 866), (1100, 860),
    (1090, 854), (1080, 852), (1060, 850.5), (1050, 851), (1030, 851.5), (1010, 851.5),
    (990, 850.5), (970, 850), (955, 848.5), (948, 846), (940, 844.5), (930, 844.5),
]
crop = art.crop((X0, Y0, X1, Y1))
big = crop.resize((crop.width * SCALE, crop.height * SCALE), Image.BICUBIC)
big_rgb = np.asarray(big).astype(float)
W, H = big.size


def poly_mask(points, size=None):
    size = size or (W, H)
    im = Image.new('L', size, 0)
    ImageDraw.Draw(im).polygon([((x - X0) * SCALE, (y - Y0) * SCALE) for x, y in points], fill=255)
    return np.asarray(im) > 127


def fill_from(rgb, known, rounds=40, r=3):
    """Spread the colours of `known` pixels into the rest (normalised box blur)."""
    acc = rgb * known[..., None]
    wt = known.astype(float)
    out = rgb.copy()
    have = known.copy()
    for _ in range(rounds):
        a = np.dstack([box_blur(acc[..., i], r) for i in range(3)])
        w_ = box_blur(wt, r)
        new = (w_ > 1e-3) & ~have
        out[new] = a[new] / w_[new, None]
        have |= new
        acc = out * have[..., None]
        wt = have.astype(float)
        if have.all():
            break
    return out


shape = poly_mask(OUTLINE)
band = 3 * SCALE  # refine the outline within ~3 art px of the traced line
inside = erode(shape, band)
outside = ~dilate(shape, band)
B = fill_from(big_rgb, outside)
F = fill_from(big_rgb, inside)
d = F - B
den = (d * d).sum(-1)
a_col = np.clip(((big_rgb - B) * d).sum(-1) / np.maximum(den, 1), 0, 1)
soft_poly = np.clip(box_blur(shape.astype(float), SCALE) , 0, 1)
contrast = np.clip((np.sqrt(den) - 40) / 40, 0, 1)  # trust colour only where F and B differ
# The headphones' pale rim is nearly the background's colour: above the shoulders the traced
# line alone gives the edge.
contrast[: (812 - Y0) * SCALE] = 0
alpha = np.where(inside, 1.0, np.where(outside, 0.0, contrast * a_col + (1 - contrast) * soft_poly))
# Not past the traced line by more than the band, and the cushion edge stays as traced.
bottom = poly_mask([(X0, 840), (X1, 840), (X1, Y1), (X0, Y1)]) & ~poly_mask(
    [(X0, 840), (X1, 815), (1135, 860), (1110, 860), (1100, 854), (1085, 850), (1060, 848),
     (1000, 848), (960, 846), (940, 841), (X0, 841)])
alpha = np.where(bottom, soft_poly, alpha)
alpha = box_blur(alpha, 1)
alpha = np.clip((alpha - 0.18) / 0.8, 0, 1)  # trim the faint background fringe
mask = alpha > 0.02
ys, xs = np.nonzero(mask)
# Box in SCALE px, rounded out to whole art px so OUT-scale sizes are exact.
box = [
    (xs.min() // SCALE) * SCALE,
    (ys.min() // SCALE) * SCALE,
    -(-(xs.max() + 1) // SCALE) * SCALE,
    -(-(ys.max() + 1) // SCALE) * SCALE,
]

# Split head / body. The body layer (shoulders, paws, hind body) is everything below a line
# along the paws' upper edge and under the headphone cups. The head layer (head, headphones)
# is drawn behind it and runs ~3 art px below that line, so a tilt never opens a gap.
BODY_TOP = [
    (X0, 812), (938, 814), (944, 818), (950, 823), (958, 826), (965, 828), (975, 826.5),
    (985, 827), (995, 831), (1005, 836), (1012, 834), (1020, 832), (1030, 832),
    (1040, 834), (1050, 837), (1058, 842), (1065, 846), (1080, 846), (1088, 840),
    (1092, 832), (X1, 820),
]
body_region = poly_mask(BODY_TOP + [(X1, Y1), (X0, Y1)])
body_soft = np.clip(box_blur(body_region.astype(float), 2), 0, 1)
head_region = ~poly_mask([(x, y + 3) for x, y in BODY_TOP] + [(X1, Y1 + 9), (X0, Y1 + 9)])
pet = sprite(big_rgb, alpha, 'pet', box)
sprite(big_rgb, alpha * body_soft, 'pet-body', box)
sprite(big_rgb, alpha * head_region, 'pet-head', box)
bw, bh = (box[2] - box[0]) // SCALE, (box[3] - box[1]) // SCALE
# Where the neck pivot sits in the sprite (fraction of its size), for the CSS rig.
print(f'pet sprite {bw * OUT}x{bh * OUT} (art {bw}x{bh}); pivot at '
      f'{(1012 - X0 - box[0] / SCALE) / bw:.3f} {(836 - Y0 - box[1] / SCALE) / bh:.3f}')
whole_img = pet

# ---- Focus-card scene ---------------------------------------------------------------------
# Otter at the laptop with plant and books, cropped inside the card so the design's own
# title, clock and buttons (right of x=515) are not part of it.
hx0, hy0, hx1, hy1 = 345, 98, 512, 213
scene = art.crop((hx0, hy0, hx1, hy1)).resize(((hx1 - hx0) * OUT, (hy1 - hy0) * OUT), Image.LANCZOS)
scene = scene.filter(ImageFilter.UnsharpMask(radius=1.6, percent=60, threshold=1))
scene.save(out_dir / 'hero.png')

if preview:
    head = Image.open(out_dir / 'pet-head.png')
    body = Image.open(out_dir / 'pet-body.png')
    tiles = []
    for layer in (head, body):
        t = Image.new('RGB', (layer.width + 40, layer.height + 40), (255, 0, 255))
        t.paste(layer, (20, 20), layer)
        tiles.append(t)
    for colour in ((243, 238, 233), (36, 52, 55), (255, 0, 255)):
        t = Image.new('RGB', (whole_img.width + 40, whole_img.height + 40), colour)
        t.paste(whole_img, (20, 20), whole_img)
        tiles.append(t)
    sheet = Image.new('RGB', (sum(t.width for t in tiles), tiles[0].height), 'white')
    x = 0
    for t in tiles:
        sheet.paste(t, (x, 0))
        x += t.width
    sheet.save(preview)
