"""Bake the desktop pet sprite atlases from the approved clay artwork.

Run with Python, NumPy, Pillow, and opencv-python-headless: python scripts/render-pets.py

Each gesture comes from a keyframe sheet in scripts/art/sheets/: one generated image with
the same character in consecutive moments of one motion, on a flat chroma-key green. The
script keys out the green, scales every sheet so its resting frame matches the pet's rest
pose, stands each frame on the floor and lines up the paws with the frame before, then
plays the frames with short eased in-betweens. Neighbouring keyframes differ only a
little, so the in-betweens read as motion rather than as one picture turning into another.

Every clip is written as a grid atlas to public/art/<pet>/<clip>.webp, and
src/components/petClips.json records its frame count, length and grid width.
"""

import json
from math import ceil, cos, sin, tau
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "scripts/art"
SHEETS = ART / "sheets"
CLIPS_FILE = ROOT / "src/components/petClips.json"
WIDTH, HEIGHT, FLOOR = 256, 196, 183
# Pixels kept clear above the ears in every frame.
HEADROOM = 3
FPS = 30
ATLAS_COLUMNS = 16
# Seconds a keyframe is held, and seconds spent changing to the next one. The change is
# kept to about two frames: a pose-to-pose cut reads as deliberate, while a long warp
# between two drawings makes limbs look like they are melting.
HOLD, BLEND = 0.3, 0.07
# Added to the hold of a clip that sets its own pace, so its beat stays as before.
PACE = HOLD - 0.22
# The hold of a drawing on a sheet of twelve in-betweens: about six drawings a second.
FINE_HOLD = 0.08
GRID_X, GRID_Y = np.meshgrid(np.arange(WIDTH, dtype=np.float32), np.arange(HEIGHT, dtype=np.float32))
GREEN = np.array([0, 1, 0], dtype=np.float32)


# ---------------------------------------------------------------------------- cutouts

def smooth(value):
    value = np.clip(value, 0, 1)
    return value * value * (3 - 2 * value)


def clean_edge(rgb, alpha):
    """Tighten a keyed edge and give it the color of the fur just inside it."""
    alpha = np.clip((alpha - 0.22) / 0.7, 0, 1)
    known = (alpha > 0.97).astype(np.float32)
    color = rgb * known[..., None]
    edge = (alpha > 0) & (known == 0)
    for _ in range(12):
        if not edge.any():
            break
        total = cv2.boxFilter(color, -1, (3, 3), normalize=False)
        weight = cv2.boxFilter(known, -1, (3, 3), normalize=False)
        fill = edge & (weight > 0)
        color[fill] = total[fill] / weight[fill][:, None]
        known[fill] = 1
        edge &= ~fill
    return np.where(((alpha > 0) & (known > 0))[..., None], color, rgb), alpha


def key_green(image):
    """Premultiplied RGBA from a character painted on chroma-key green."""
    rgb = np.array(image.convert("RGB"), dtype=np.float32) / 255
    green = rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2])
    alpha = np.clip((0.62 - green) / 0.5, 0, 1)
    rgb = np.clip((rgb - (1 - alpha[..., None]) * GREEN) / np.maximum(alpha[..., None], 0.01), 0, 1)
    # No pet is greener than it is red or blue: drop the green spill on the fur.
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]))
    rgb, alpha = clean_edge(rgb, alpha)
    return np.dstack((rgb * alpha[..., None], alpha)).astype(np.float32)


def key_alpha(image):
    """Premultiplied RGBA from a studio cutout that already has transparency."""
    rgba = np.array(image.convert("RGBA"), dtype=np.float32) / 255
    rgb, alpha = rgba[..., :3], np.clip((rgba[..., 3] - 0.035) / 0.955, 0, 1)
    alpha[(rgb[..., 0] > 0.96) & (rgb[..., 1] < 0.08) & (rgb[..., 2] < 0.08)] = 0
    return np.dstack((rgb * alpha[..., None], alpha)).astype(np.float32)


def crop(cutout, min_area):
    """The character's tight box, without specks smaller than min_area pixels."""
    solid = (cutout[..., 3] > 0.46).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(solid, 8)
    keep = np.zeros_like(solid, dtype=bool)
    for label in range(1, count):
        if stats[label, cv2.CC_STAT_AREA] >= min_area:
            keep |= labels == label
    if not keep.any():
        raise ValueError("A keyframe cell is empty")
    keep = cv2.dilate(keep.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    cutout = cutout * keep[..., None]
    yy, xx = np.where(keep)
    top, left, bottom, right = yy.min(), xx.min(), yy.max() + 1, xx.max() + 1
    return cutout[top:bottom, left:right], (left, top)


def scaled(cutout, scale):
    return cv2.resize(cutout, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)


def place(cutout, left, bottom):
    """Paste a stage-scale cutout with its box at (left, bottom) on an empty stage."""
    stage = np.zeros((HEIGHT, WIDTH, 4), dtype=np.float32)
    h, w = cutout.shape[:2]
    top = bottom - h
    x0, y0 = max(0, left), max(0, top)
    x1, y1 = min(WIDTH, left + w), min(HEIGHT, top + h)
    if x1 <= x0 or y1 <= y0:
        return stage
    stage[y0:y1, x0:x1] = cutout[y0 - top:y1 - top, x0 - left:x1 - left]
    return stage


def bounds(pose):
    alpha = pose[..., 3] > 0.16
    yy, xx = np.where(alpha)
    return xx.min(), yy.min(), xx.max() + 1, yy.max() + 1


def lab_mean(image):
    solid = image[..., 3] > 0.95
    rgb = image[..., :3][solid] / image[..., 3:4][solid]
    return cv2.cvtColor(np.float32(rgb[None]), cv2.COLOR_RGB2LAB)[0].mean(0)


def color_shift(pose, reference, strength=0.55):
    """How far to move a sheet's fur color toward the rest pose, measured on its rest frame."""
    return (lab_mean(reference) - lab_mean(pose)) * strength


def shift_color(pose, shift):
    alpha = pose[..., 3:4]
    rgb = np.clip(pose[..., :3] / np.maximum(alpha, 1e-5), 0, 1)
    lab = cv2.cvtColor(np.float32(rgb), cv2.COLOR_RGB2LAB) + shift
    rgb = np.clip(cv2.cvtColor(np.float32(lab), cv2.COLOR_LAB2RGB), 0, 1)
    return np.concatenate((rgb * alpha, alpha), axis=2)


# ---------------------------------------------------------------------- rest poses

def rest_pose(kind, spec):
    """The pet's still pose, standing on the floor in the middle of the stage."""
    source, key = spec["rest"]
    cutout, _ = crop(key(Image.open(source)), 400)
    h, w = cutout.shape[:2]
    scale = spec["width"] / w if "width" in spec else spec["height"] / h
    cutout = scaled(cutout, scale)
    h, w = cutout.shape[:2]
    return place(cutout, (WIDTH - w) // 2, FLOOR)


# --------------------------------------------------------------------- keyframe sheets

def band_iou(a, b, top, bottom=FLOOR):
    a, b = a[top:bottom] > 0.5, b[top:bottom] > 0.5
    union = (a | b).sum()
    return (a & b).sum() / union if union else 0


def fit(pose):
    """Shrink one frame around its paws just enough to stay inside the stage."""
    left, top, right, bottom = bounds(pose)
    center = (left + right) / 2
    factor = min(1, (bottom - HEADROOM) / (bottom - top),
                 (WIDTH / 2 - 1) / max(center - left, right - center, 1))
    if factor >= 1:
        return pose
    matrix = np.float32([[factor, 0, center * (1 - factor)], [0, factor, bottom * (1 - factor)]])
    return cv2.warpAffine(pose, matrix, (WIDTH, HEIGHT))


def load_sheet(kind, name, cols, rows, rest, anchor=1, air=(), width=None, area=None):
    """Cut a keyframe sheet into frames registered to the pet's rest pose.

    anchor is the 1-based frame drawn in the rest pose: the whole sheet is scaled so that
    frame matches the rest pose. Frames listed in air keep their height above the floor
    as drawn; every other frame stands on the floor. A sheet with no rest frame (a running
    cycle) is sized instead by width, the width of its first frame, or by area, its
    typical body area as a share of the rest pose's.
    """
    image = Image.open(SHEETS / f"{kind}-{name}.webp")
    cell_w, cell_h = image.width / cols, image.height / rows
    cutout = key_green(image)
    frames = []
    for index in range(cols * rows):
        x0, y0 = round(index % cols * cell_w), round(index // cols * cell_h)
        cell = cutout[y0:round(y0 + cell_h), x0:x0 + round(cell_w)]
        piece, (left, top) = crop(cell, cell.shape[0] * cell.shape[1] * 0.0006)
        frames.append((piece, left, top))
    lifts = air_lifts(frames, cols, air)
    rx0, ry0, rx1, ry1 = bounds(rest)
    if area:
        # The body keeps the rest pose's bulk on average, so starting to run does not
        # make the pet shrink or grow; scaling by one stretched-out stride did.
        bulk = np.median([(piece[..., 3] > 0.5).sum() for piece, _, _ in frames])
        scale = (area * (rest[..., 3] > 0.5).sum() / bulk) ** 0.5
        width = True
    elif width:
        scale = width / frames[0][0].shape[1]
    else:
        piece = frames[anchor - 1][0]
        scale = ((ry1 - ry0) / piece.shape[0] + (rx1 - rx0) / piece.shape[1]) / 2
    if not width:
        # A gesture keeps the rest pose's size; only a frame that would leave the stage,
        # such as the otter standing up tall, is drawn a little smaller.
        poses = [fit(p) for p in arrange_frames(frames, scale, rest, anchor, lifts)]
        shift = color_shift(poses[anchor - 1], rest)
        return [shift_color(p, shift) for p in poses]
    for attempt in range(6):
        # A cycle is scaled as a whole: frames of different sizes would make it jitter.
        poses = arrange_frames(frames, scale, rest, anchor, lifts, fit_each=False, by_body=True)
        lowest_top = min(bounds(p)[1] for p in poses)
        widest = max(max(bounds(p)[2], WIDTH - bounds(p)[0]) for p in poses)
        if lowest_top >= HEADROOM and widest <= WIDTH - 1:
            break
        scale *= 0.97
    else:
        raise ValueError(f"{kind}-{name} does not fit the pet frame")
    if attempt:
        print(f"  {kind}-{name}: scaled down {1 - 0.97 ** attempt:.0%} to fit")
    shift = color_shift(poses[0 if width else anchor - 1], rest)
    return [shift_color(p, shift) for p in poses]


def air_lifts(frames, cols, air):
    """How high each frame listed in air is drawn above the floor, in sheet pixels.

    The height is measured from the floor of the frames standing in the same row of the
    sheet: an image model does not always draw every row's floor at the same height.
    """
    bottoms = [top + piece.shape[0] for piece, _, top in frames]
    grounded = [i for i in range(len(frames)) if i + 1 not in air]
    lifts = {}
    for number in air:
        row = [i for i in grounded if i // cols == (number - 1) // cols] or grounded
        floor = float(np.median([bottoms[i] for i in row]))
        lifts[number] = max(0.0, floor - bottoms[number - 1])
    return lifts


def arrange_frames(frames, scale, rest, anchor, lifts, fit_each=True, by_body=False):
    """Stand each frame on the floor and line it up with the frame before.

    Standing gestures line up the planted paws. A run (by_body) lines up the body
    instead: pinning the paws of a stride would make a leg look stuck while the body
    slides over it. A frame in lifts (a jump) hangs that far above the floor instead.
    """
    rx0, _, rx1, ry1 = bounds(rest)
    pieces = [(scaled(piece, scale), left * scale, top * scale) for piece, left, top in frames]
    a_piece, a_left, _ = pieces[anchor - 1]
    offset_x = (rx0 + rx1) / 2 - (a_left + a_piece.shape[1] / 2)
    height = ry1 - bounds(rest)[1]
    band, band_end = (FLOOR - int(height * 0.85), FLOOR - int(height * 0.35)) if by_body \
        else (FLOOR - int(height * 0.3), FLOOR)
    poses, previous = [], None
    for index, (piece, left, top) in enumerate(pieces):
        bottom = FLOOR - round(lifts.get(index + 1, 0) * scale)
        x = round(left + offset_x)
        # A pose too tall or wide for the stage, such as the otter standing up, is drawn a
        # little smaller around its paws, before anything is cut off at the edge.
        h, w = piece.shape[:2]
        factor = min(1, (bottom - HEADROOM) / h, (WIDTH - 2) / w)
        if fit_each and factor < 1:
            piece = scaled(piece, factor)
            x += round((w - piece.shape[1]) / 2)
        if previous is not None and index + 1 not in lifts:
            # Keep the planted paws where they were in the frame before.
            x += max(range(-18, 19), key=lambda dx: band_iou(
                place(piece, x + dx, bottom)[..., 3], previous[..., 3], band, band_end)
                - abs(dx) * 1e-4)
        overflow = max(0, 1 - x, x + piece.shape[1] - (WIDTH - 1))
        if fit_each and overflow:
            # Leaning out of the stage, like the dachshund's nose when it sniffs: draw the
            # frame a touch smaller around its middle so nothing is cut at the edge.
            w = piece.shape[1]
            piece = scaled(piece, (w - 2 * overflow) / w)
            x += round((w - piece.shape[1]) / 2)
        pose = place(piece, x, bottom)
        poses.append(pose)
        previous = pose
    return poses


# ------------------------------------------------------------------------- motion

def grayscale(pose):
    matte = np.array([0.27, 0.37, 0.49], dtype=np.float32)
    composite = pose[..., :3] + (1 - pose[..., 3:4]) * matte
    return cv2.cvtColor(np.uint8(np.clip(composite, 0, 1) * 255), cv2.COLOR_RGB2GRAY)


def iou(a, b):
    a, b = a[..., 3] > 0.5, b[..., 3] > 0.5
    return (a & b).sum() / max((a | b).sum(), 1)


class Morph:
    """Optical-flow in-betweens between registered poses."""

    def __init__(self, swap=True):
        # swap: change to the next picture halfway when two poses differ a lot. A run
        # cycle blends instead: its strides follow each other too quickly to swap cleanly.
        self.swap = swap
        self.flows = {}
        self.optical = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)

    def flow(self, a, b):
        key = (id(a), id(b))
        if key not in self.flows:
            self.flows[key] = self.optical.calc(grayscale(a), grayscale(b), None)
        return self.flows[key]

    def between(self, a, b, progress):
        if a is b or progress <= 0:
            return a
        if progress >= 1:
            return b

        def warp(image, flow, amount):
            x = GRID_X - flow[..., 0] * amount
            y = GRID_Y - flow[..., 1] * amount
            offset = cv2.remap(flow, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            return cv2.remap(image, GRID_X - offset[..., 0] * amount,
                             GRID_Y - offset[..., 1] * amount, cv2.INTER_LINEAR)

        if self.swap and iou(a, b) < 0.85:
            # Too different to blend: cut straight to the next drawing, as hand-drawn
            # animation does. Warping one into the other tears thin parts like paws.
            return a if progress < 0.5 else b
        first = warp(a, self.flow(a, b), progress)
        second = warp(b, self.flow(b, a), 1 - progress)
        mixed = first * (1 - progress) + second * progress
        opacity = mixed[..., 3:4]
        solid = smooth((opacity - 0.34) / 0.32)
        mixed[..., :3] *= solid / np.maximum(opacity, 1e-5)
        mixed[..., 3:4] = solid
        return mixed


def plant(pose, lift=0.0, widen=0.0, sway=0.0):
    """Breathe, squash or lean the body while the paws stay on the floor."""
    if not (lift or widen or sway):
        return pose
    left, top, right, bottom = bounds(pose)
    height = bottom - top
    columns = pose[..., 3].sum(axis=0)
    center = float((columns * np.arange(WIDTH)).sum() / max(columns.sum(), 1e-5))
    lift = min(lift, max(0.0, (top - HEADROOM) / height))
    u = np.clip((bottom - GRID_Y) / height, 0, 1.4)
    rise = u * smooth(u / 0.4)
    girth = smooth(u / 0.32) * (1 - 0.45 * smooth((u - 0.6) / 0.4))
    lean = np.minimum(u, 1.2) ** 2
    source_x = center + (GRID_X - center) / (1 + widen * girth) - sway * lean
    source_y = GRID_Y + lift * height * rise
    return cv2.remap(pose, source_x.astype(np.float32), source_y.astype(np.float32),
                     cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def timeline(steps, loop=False, blend=BLEND):
    """Expand (pose, hold) steps into (start, end, from, to) segments."""
    segments, time = [], 0.0
    pairs = list(zip(steps, steps[1:] + (steps[:1] if loop else [])))
    for (pose, hold), (following, _) in pairs:
        if hold:
            segments.append((time, time + hold, pose, pose))
            time += hold
        if following is not pose:
            segments.append((time, time + blend, pose, following))
            time += blend
    return segments, time


def render(segments, seconds, morph, loop):
    count = max(2, round(seconds * FPS))
    frames = []
    for index in range(count if loop else count + 1):
        time = seconds * index / count
        for start, end, a, b in segments:
            if time <= end or (start, end, a, b) == segments[-1]:
                progress = 0 if end == start else min(1, (time - start) / (end - start))
                pose = morph.between(a, b, float(smooth(progress)))
                break
        # A slow breath keeps held keyframes from looking frozen.
        frames.append(fit(plant(pose, lift=0.006 * (1 - cos(tau * time / 1.7)) / 2)))
    return frames


# --------------------------------------------------------------------------- pets

def steps(poses, sequence, hold=HOLD, loop=False):
    """Turn a sequence of 'rest', keyframe numbers or (keyframe, seconds) into steps.

    A gesture ends on its last drawing; a loop holds it like the others before it wraps.
    """
    result = []
    for item in sequence:
        frame, seconds = item if isinstance(item, tuple) else (item, hold)
        if frame == "rest":
            seconds = 0 if not result else seconds
        result.append((poses[frame], seconds))
    if not loop:
        result[-1] = (result[-1][0], 0)
    return result


def gestures(kind, rest):
    """Each pet's clips: a keyframe sheet and the order its frames are played in."""
    def sheet(name, cols=3, rows=2, **options):
        frames = load_sheet(kind, name, cols, rows, rest, **options)
        return {"rest": rest, **{i + 1: pose for i, pose in enumerate(frames)}}

    def fine(name, **options):
        return sheet(name, 4, 3, **options)

    def span(first, last):
        return list(range(first, last + 1))

    clips = {}

    def clip(name, poses, sequence, loop=False, hold=None, blend=BLEND):
        if hold is None:
            hold = FINE_HOLD if len(poses) > 7 else HOLD
        clips[name] = (steps(poses, sequence, hold, loop), loop, blend)

    # Shiba, Cún Trắng and the otter are drawn on 4 x 3 sheets of twelve close in-betweens
    # (scripts/art/pet-prompts.py), so each drawing is held only briefly.
    if kind == "shiba":
        clip("greet", fine("greet"), ["rest", *span(1, 5), (6, 0.15), *span(7, 10), *span(7, 10), 11, 12, "rest"])
        clip("look", fine("look"), ["rest", 1, 2, 3, 4, (5, 0.4), (6, 0.3), 7, 8, 9, (10, 0.4), 11, 12, "rest"])
        clip("stretch", fine("stretch"), ["rest", *span(1, 4), (5, 0.5), *span(6, 12), "rest"])
        clip("cheer", fine("cheer", air={4, 5, 6}), ["rest", *span(1, 4), (5, 0.06), *span(6, 12), "rest"], hold=0.05)
        clip("wag", fine("wag"), ["rest", *span(1, 10), *span(3, 10), 11, 12, "rest"], hold=0.05)
        clip("yawn", fine("yawn"), ["rest", *span(1, 4), (5, 0.5), *span(6, 12), "rest"])
        clip("roll", fine("roll"), ["rest", *span(1, 4), (5, 0.2), 6, (7, 0.2), *span(8, 12), "rest"])
        clip("nap", fine("nap"), ["rest", 1, 2, (3, 0.3), *[(f, 0.55) for f in (4, 5, 6, 7, 4, 5, 6, 7)], *span(8, 12), "rest"])
    elif kind == "spitz":
        clip("greet", fine("greet"), ["rest", 1, 2, 3, (4, 0.15), *span(5, 9), *span(5, 9), 10, 11, 12, "rest"])
        clip("look", fine("look"), ["rest", 1, 2, 3, (4, 0.4), 5, 6, (7, 0.2), 8, (9, 0.4), 10, 11, 12, "rest"])
        clip("stretch", fine("stretch"), ["rest", *span(1, 4), (5, 0.4), *span(6, 12), "rest"])
        clip("spin", fine("spin"), ["rest", *span(1, 12), "rest"], hold=0.07)
        clip("shake", fine("shake"), ["rest", *span(1, 7), (8, 0.2), *span(9, 12), "rest"], hold=0.04)
        clip("beg", fine("beg"), ["rest", *span(1, 8), *span(5, 8), *span(9, 12), "rest"])
        clip("scratch", fine("scratch"), ["rest", *span(1, 9), *span(4, 9), 10, 11, 12, "rest"], hold=0.04)
    elif kind == "otter":
        clip("greet", fine("greet"), ["rest", *span(1, 5), (6, 0.15), 7, 8, 9, 7, 8, 9, 10, 11, 12, "rest"])
        clip("look", fine("look"), ["rest", 1, 2, 3, (4, 0.2), (5, 0.3), (6, 0.4), 7, (8, 0.4), *span(9, 12), "rest"])
        clip("cheer", fine("cheer"), ["rest", *span(1, 8), (9, 0.2), 10, 11, 12, "rest"], hold=0.06)
        clip("groom", fine("groom"), ["rest", *span(1, 7), *span(4, 12), "rest"])
        clip("headphones", fine("headphones"), ["rest", 1, 2, 3, (4, 0.2), 5, 6, 7, (8, 0.3), *span(9, 12), "rest"])
        clip("stretch", fine("stretch"), ["rest", 1, 2, 3, (4, 0.4), (5, 0.3), *span(6, 12), "rest"])
        # Bobbing to the beat: eight drawings held a moment each, looping.
        clip("music", sheet("music", 4, 2), span(1, 8), loop=True, hold=0.13)
    elif kind == "dachshund":
        clip("greet", sheet("greet"), ["rest", 1, 2, 3, 2, 3, 4, 5, 6, "rest"], hold=0.2+PACE)
        clip("look", sheet("look"), ["rest", 1, 2, (3, 0.5), 4, (4, 0.4), 5, 6, "rest"])
        clip("stretch", sheet("stretch"), ["rest", 1, 2, 3, (4, 0.6), 5, 6, "rest"])
        clip("cheer", sheet("cheer", air={3, 4}), ["rest", 1, 2, 3, (4, 0.12), 5, 6, "rest"], hold=0.2+PACE)
        clip("sniff", sheet("sniff"), ["rest", 1, 2, 3, 4, 3, 4, 5, 6, "rest"])
        clip("dig", sheet("dig"), ["rest", 1, 2, 3, 4, 3, 4, 3, 4, 5, 6, "rest"], hold=0.17+PACE)
        nap = sheet("nap")
        clip("nap", nap, ["rest", 1, 2, (3, 0.8), (4, 0.8), (3, 0.8), (4, 0.8), (3, 0.6), 5, 6, "rest"])
    elif kind == "hedgehog":
        clip("greet", sheet("greet"), ["rest", 1, 2, 3, 4, 5, 4, 5, 3, 6, "rest"])
        clip("look", sheet("look"), ["rest", 1, 2, (3, 0.5), (4, 0.5), 5, 6, "rest"])
        clip("sniff", sheet("sniff"), ["rest", 1, 2, 3, 4, 3, 4, 5, 6, "rest"])
        clip("curl", sheet("curl"), ["rest", 1, 2, (3, 0.7), (4, 0.8), 5, 6, "rest"])
        clip("stretch", sheet("stretch"), ["rest", 1, 2, 3, (4, 0.6), 5, 6, "rest"])
        clip("cheer", sheet("cheer", air={3, 4}), ["rest", 1, 2, 3, (4, 0.12), 5, 6, "rest"], hold=0.2+PACE)
        clip("nap", sheet("nap"), ["rest", 1, 2, (3, 0.8), (4, 0.8), (3, 0.8), (4, 0.8), (3, 0.6), 5, 6, "rest"])
    elif kind == "cat":
        clip("greet", sheet("greet"), ["rest", 1, 2, 3, 4, 5, 4, 5, 6, "rest"])
        clip("groom", sheet("groom"), ["rest", 1, 2, 3, 2, 3, 4, 5, 4, 5, 6, "rest"])
        clip("stretch", sheet("stretch"), ["rest", 1, 2, 3, (4, 0.6), 5, 6, "rest"])
        clip("look", sheet("look"), ["rest", 1, 2, (3, 0.5), (4, 0.5), 5, 6, "rest"])
        clip("swat", sheet("swat"), ["rest", 1, (2, 0.5), 3, 4, 3, 4, 5, 6, "rest"])
        clip("cheer", sheet("cheer", air={3, 4}), ["rest", 1, 2, 3, (4, 0.12), 5, 6, "rest"], hold=0.2+PACE)
        clip("nap", sheet("nap"), ["rest", 1, 2, (3, 0.8), (4, 0.8), (3, 0.8), (4, 0.8), (3, 0.6), 5, 6, "rest"])
    elif kind == "rabbit":
        clip("greet", sheet("greet"), ["rest", 1, 2, 3, 4, 5, 4, 5, 6, "rest"])
        clip("sniff", sheet("sniff"), ["rest", 1, 2, 3, 4, 3, 4, 5, 6, "rest"])
        clip("groom", sheet("groom"), ["rest", 1, 2, 3, 2, 3, (4, 0.6), 5, 6, "rest"])
        clip("look", sheet("look"), ["rest", 1, 2, (3, 0.6), (4, 0.6), 5, 6, "rest"])
        clip("cheer", sheet("cheer", air={3, 4}), ["rest", 1, 2, 3, (4, 0.12), 5, 6, "rest"], hold=0.2+PACE)
        clip("nap", sheet("nap"), ["rest", 1, 2, (3, 0.8), (4, 0.8), (3, 0.8), (4, 0.8), (3, 0.6), 5, 6, "rest"])
    elif kind == "redpanda":
        clip("greet", fine("greet"), ["rest", 1, 2, 3, (4, 0.15), *span(5, 9), *span(5, 9), 10, 11, 12, "rest"])
        clip("cheer", sheet("cheer"), ["rest", 1, 2, (3, 0.5), (4, 0.4), 5, 6, "rest"])
        clip("look", sheet("look"), ["rest", 1, 2, (3, 0.5), (4, 0.5), 5, 6, "rest"])
        clip("groom", sheet("groom"), ["rest", 1, 2, 3, 2, 3, 4, 5, 4, 5, 6, "rest"])
        clip("hug", sheet("hug"), ["rest", 1, 2, (3, 0.7), (4, 0.7), (3, 0.5), 5, 6, "rest"])
        clip("stretch", sheet("stretch"), ["rest", 1, 2, 3, (4, 0.6), 5, 6, "rest"])
        clip("nap", sheet("nap"), ["rest", 1, 2, (3, 0.8), (4, 0.8), (3, 0.8), (4, 0.8), (3, 0.6), 5, 6, "rest"])
    return clips


PETS = {
    # run: the width of a 3 x 2 cycle's first stride, or an eight-stride 4 x 2 cycle sized
    # by its body area as a share of the rest pose's, with the frames drawn in the air.
    "shiba": {"rest": (ART / "shiba-rest.webp", key_alpha), "width": 218, "run": {"area": 1.0, "air": {3, 4, 5}}},
    "spitz": {"rest": (ART / "spitz-rest.webp", key_alpha), "height": 174, "run": {"area": 1.0}},
    "otter": {"rest": (SHEETS / "otter-rest.webp", key_green), "width": 214, "run": {"area": 1.0}},
    "dachshund": {"rest": (SHEETS / "dachshund-rest.webp", key_green), "width": 226, "run": 226},
    "hedgehog": {"rest": (SHEETS / "hedgehog-rest.webp", key_green), "width": 204, "run": 204},
    "cat": {"rest": (SHEETS / "cat-rest.webp", key_green), "height": 172, "run": 214},
    "rabbit": {"rest": (SHEETS / "rabbit-rest.webp", key_green), "width": 206, "run": 214},
    "redpanda": {"rest": (SHEETS / "redpanda-rest.webp", key_green), "height": 172, "run": 220},
}


def straight_rgba(pixels):
    alpha = np.clip(pixels[..., 3:4], 0, 1)
    rgb = np.clip(pixels[..., :3] / np.maximum(alpha, 1e-5), 0, 1)
    return Image.fromarray(np.uint8(np.round(np.concatenate((rgb, alpha), axis=2) * 255)), "RGBA")


def save(kind, clip, frames, seconds, loop, manifest):
    destination = ROOT / "public/art" / kind
    destination.mkdir(parents=True, exist_ok=True)
    columns = min(ATLAS_COLUMNS, len(frames))
    rows = ceil(len(frames) / columns)
    atlas = Image.new("RGBA", (WIDTH * columns, HEIGHT * rows))
    for index, frame in enumerate(frames):
        atlas.paste(straight_rgba(frame), (index % columns * WIDTH, index // columns * HEIGHT))
    atlas.save(destination / f"{clip}.webp", quality=88, method=6)
    manifest[clip] = {"frames": len(frames), "ms": round(seconds * 1000), "cols": columns,
                      **({"loop": True} if loop else {})}
    print(f"{kind} {clip}: {len(frames)} frames, {seconds:.2f} s")


def bake(kind, spec):
    rest = rest_pose(kind, spec)
    destination = ROOT / "public/art" / kind
    destination.mkdir(parents=True, exist_ok=True)
    straight_rgba(rest).save(destination / "rest.webp", quality=92, method=6)
    manifest, morph = {}, Morph()

    idle_seconds = 4.0
    idle_frames = round(idle_seconds * FPS)
    idle = []
    for index in range(idle_frames):
        phase = tau * index / idle_frames
        breath = (1 - cos(phase)) / 2
        idle.append(plant(rest, lift=0.02 * breath, widen=0.013 * breath, sway=0.7 * sin(phase)))
    save(kind, "idle", idle, idle_seconds, True, manifest)

    if isinstance(spec["run"], dict):
        frames = load_sheet(kind, "run", 4, 2, rest, area=spec["run"]["area"],
                            air=spec["run"].get("air", ()))
        cycle = 0.64
    else:
        frames = load_sheet(kind, "run", 3, 2, rest, width=spec["run"])
        cycle = 0.58
    # Each drawn stride is shown as drawn, with only a short ease between them, since an
    # optical-flow in-between of swinging legs smears them.
    run_steps = [(pose, 0.05 if len(frames) > 6 else 0.058) for pose in frames]
    blend = cycle / len(run_steps) - run_steps[0][1]
    segments, seconds = timeline(run_steps, loop=True, blend=blend)
    save(kind, "run", render(segments, seconds, Morph(swap=False), True), seconds, True, manifest)

    for clip, (clip_steps, loop, blend) in gestures(kind, rest).items():
        segments, seconds = timeline(clip_steps, loop, blend)
        save(kind, clip, render(segments, seconds, morph, loop), seconds, loop, manifest)
    return manifest


if __name__ == "__main__":
    import sys

    cv2.setNumThreads(4)
    manifest = json.loads(CLIPS_FILE.read_text())
    if "idle" in manifest:
        # The earlier format shared one set of clips between every pet.
        manifest = {}
    for pet in sys.argv[1:] or PETS:
        manifest[pet] = bake(pet, PETS[pet])
    lines = []
    for pet in PETS:
        if pet not in manifest:
            continue
        # Written the way Prettier formats it, so a re-bake leaves no formatting diff.
        clips = ",\n".join(
            f'    "{name}": {{ ' + ", ".join(f'"{k}": {json.dumps(v)}' for k, v in data.items()) + " }"
            for name, data in manifest[pet].items())
        lines.append(f'  "{pet}": {{\n{clips}\n  }}')
    CLIPS_FILE.write_text("{\n" + ",\n".join(lines) + "\n}\n", newline="\n")
