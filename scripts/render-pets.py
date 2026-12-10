"""Bake the Shiba and Cún Trắng sprite strips from the approved clay poses.

Run with Python, NumPy, Pillow, and opencv-python-headless.

Gestures are animated pose to pose: each approved pose is held and kept alive with small
deformations, and the change to the next pose takes only a few frames, so two poses are
never visibly blended. Every deformation of a pose that touches the floor is anchored at
the paws: the body rises, widens or leans above them while the paws stay where they are.
Only a pet in the air is moved or tilted as a whole.
"""

import json
from math import cos, pi, radians, sin, tau
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CLIPS_FILE = ROOT / "src/components/petClips.json"
WIDTH, HEIGHT, FLOOR = 256, 196, 183
FPS = 24
POSES = ("stretch", "greet", "look", "extended", "gathered", "jump")
# Cún Trắng sits upright, so it is drawn larger to carry the same visual weight as the
# long Shiba and the otter.
SCALE = {"shiba": 1.08, "spitz": 1.27}
# Pixels kept clear above the ears in every frame.
HEADROOM = 3
GRID_X, GRID_Y = np.meshgrid(np.arange(WIDTH, dtype=np.float32), np.arange(HEIGHT, dtype=np.float32))


def arrange(image, *, width=None, height=None, blue_background=False):
    """Register a cutout to the same floor and horizontal center as the other poses."""
    rgba = np.array(image.convert("RGBA"), dtype=np.float32) / 255
    rgb, alpha = rgba[..., :3], rgba[..., 3]
    if blue_background:
        blue = rgb[..., 2] - np.maximum(rgb[..., 0], rgb[..., 1])
        alpha = 1 - np.clip((blue - 0.035) / 0.58, 0, 1)
        backdrop = np.array([0.015, 0.35, 1], dtype=np.float32)
        rgb = np.clip((rgb - (1 - alpha[..., None]) * backdrop) /
                      np.maximum(alpha[..., None], 0.01), 0, 1)
    else:
        # Discard stray matte pixels around the studio cutouts before downsampling.
        alpha = np.clip((alpha - 0.035) / 0.955, 0, 1)
        red_fringe = (rgb[..., 0] > 0.96) & (rgb[..., 1] < 0.08) & (rgb[..., 2] < 0.08)
        alpha[red_fringe] = 0
    yy, xx = np.where(alpha > 0.46)
    if not len(xx):
        raise ValueError("The pose sheet contains an empty cell")
    left, top = max(0, xx.min() - 2), max(0, yy.min() - 2)
    right, bottom = min(image.width, xx.max() + 3), min(image.height, yy.max() + 3)
    crop = np.dstack((rgb * alpha[..., None], alpha))[top:bottom, left:right]
    scale = width / crop.shape[1] if width else height / crop.shape[0]
    cutout = cv2.resize(crop, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    h, w = cutout.shape[:2]
    if h > FLOOR or w > WIDTH:
        raise ValueError(f"Pose exceeds the pet frame: {w} × {h}")
    stage = np.zeros((HEIGHT, WIDTH, 4), dtype=np.float32)
    x = (WIDTH - w) // 2
    stage[FLOOR - h:FLOOR, x:x + w] = cutout
    return stage


def pose_sheet(kind):
    prefix = ROOT / "scripts/art" / kind
    still = Image.open(prefix.with_name(f"{kind}-rest.webp"))
    sheet = Image.open(prefix.with_name(f"{kind}-poses.webp"))
    if sheet.width % 3 or sheet.height % 2:
        raise ValueError(f"Unexpected pose sheet dimensions for {kind}")
    cell_w, cell_h = sheet.width // 3, sheet.height // 2
    dog = kind == "shiba"
    k = SCALE[kind]
    poses = {"rest": arrange(still, **({"width": round(202 * k)} if dog else {"height": round(137 * k)}))}
    for i, name in enumerate(POSES):
        x, y = i % 3 * cell_w, i // 3 * cell_h
        cell = sheet.crop((x, y, x + cell_w, y + cell_h))
        size = (
            {"width": round((210, 202, 196, 206, 200, 184)[i] * k)} if dog
            else {"height": round((109, 137, 138, 111, 113, 134)[i] * k)}
        )
        poses[name] = arrange(cell, **size, blue_background=dog)
    return poses


def transform(pose, x=0, y=0, sx=1, sy=1, angle=0):
    """Tilt or squash the pose around its floor contact point."""
    theta = radians(angle)
    a, b = cos(theta) * sx, sin(theta) * sy
    c, d = -sin(theta) * sx, cos(theta) * sy
    cx, cy = WIDTH / 2, FLOOR
    matrix = np.array([[a, b, x + cx - a * cx - b * cy],
                       [c, d, y + cy - c * cx - d * cy]], dtype=np.float32)
    return cv2.warpAffine(pose, matrix, (WIDTH, HEIGHT))


def smooth(value):
    value = np.clip(value, 0, 1)
    return value * value * (3 - 2 * value)


def silhouette(pose):
    alpha = pose[..., 3]
    rows = np.where(alpha.max(axis=1) > 0.3)[0]
    columns = alpha.sum(axis=0)
    center = float((columns * np.arange(WIDTH)).sum() / max(columns.sum(), 1e-5))
    return int(rows.min()), center


def plant(pose, lift=0.0, widen=0.0, sway=0.0):
    """Breathe, squash or lean the body while the paws stay on the floor.

    lift stretches the body upward (negative squashes it) as a fraction of its height,
    widen fills out the chest and flanks, and sway moves the head sideways in pixels.
    """
    if not (lift or widen or sway):
        return pose
    top, center = silhouette(pose)
    height = FLOOR - top
    lift = min(lift, max(0.0, (top - HEADROOM) / height))
    u = np.clip((FLOOR - GRID_Y) / height, 0, 1.4)
    # Nothing moves at the floor; the effect fades in above the paws.
    rise = u * smooth(u / 0.4)
    girth = smooth(u / 0.32) * (1 - 0.45 * smooth((u - 0.6) / 0.4))
    lean = np.minimum(u, 1.2) ** 2
    source_x = center + (GRID_X - center) / (1 + widen * girth) - sway * lean
    source_y = GRID_Y + lift * height * rise
    return cv2.remap(pose, source_x.astype(np.float32), source_y.astype(np.float32),
                     cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def wave(pose, rig, amount):
    """Swing the raised paw around its shoulder; the rest of the body keeps still."""
    if not amount:
        return pose
    (px, py), (cx, cy), sigma, degrees = rig
    weight = np.exp(-((GRID_X - cx) ** 2 + (GRID_Y - cy) ** 2) / (2 * sigma * sigma))
    theta = -radians(degrees * amount) * weight
    dx, dy = GRID_X - px, GRID_Y - py
    source_x = px + np.cos(theta) * dx - np.sin(theta) * dy
    source_y = py + np.sin(theta) * dx + np.cos(theta) * dy
    return cv2.remap(pose, source_x.astype(np.float32), source_y.astype(np.float32),
                     cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def airborne(pose, rise=0.0, dx=0.0, tilt=0.0):
    """Move a pet that is off the floor; it may turn around its middle."""
    if not (rise or dx or tilt):
        return pose
    top, center = silhouette(pose)
    rise = min(rise, max(0.0, top - HEADROOM - 2))
    matrix = cv2.getRotationMatrix2D((center, (top + FLOOR) / 2), tilt, 1)
    matrix[0, 2] += dx
    matrix[1, 2] -= rise
    return cv2.warpAffine(pose, matrix, (WIDTH, HEIGHT))


def grayscale(pose):
    matte = np.array([0.27, 0.37, 0.49], dtype=np.float32)
    composite = pose[..., :3] + (1 - pose[..., 3:4]) * matte
    return cv2.cvtColor(np.uint8(np.clip(composite, 0, 1) * 255), cv2.COLOR_RGB2GRAY)


class PoseSequence:
    def __init__(self, poses):
        self.poses = poses
        self.flows = {}
        self.optical = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)

    def flow(self, start, end):
        key = (start, end)
        if key not in self.flows:
            self.flows[key] = self.optical.calc(grayscale(self.poses[start]),
                                                grayscale(self.poses[end]), None)
        return self.flows[key]

    def interpolate(self, start, end, progress, blend=True):
        a, b = self.poses[start], self.poses[end]
        if start == end or progress <= 0:
            return a
        if progress >= 1:
            return b

        def warp(image, flow, amount):
            x = GRID_X - flow[..., 0] * amount
            y = GRID_Y - flow[..., 1] * amount
            offset = cv2.remap(flow, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            return cv2.remap(image, GRID_X - offset[..., 0] * amount,
                             GRID_Y - offset[..., 1] * amount, cv2.INTER_LINEAR)

        if not blend:
            # A quick pose change shows one smeared pose, never two faces at once.
            if progress < 0.5:
                return warp(a, self.flow(start, end), progress)
            return warp(b, self.flow(end, start), 1 - progress)
        first = warp(a, self.flow(start, end), progress)
        second = warp(b, self.flow(end, start), 1 - progress)
        mixed = first * (1 - progress) + second * progress
        opacity = mixed[..., 3:4]
        # Keep a single silhouette when a paw or ear becomes occluded between poses.
        solid = np.clip((opacity - 0.34) / 0.32, 0, 1)
        solid = solid * solid * (3 - 2 * solid)
        mixed[..., :3] *= solid / np.maximum(opacity, 1e-5)
        mixed[..., 3:4] = solid
        return mixed

    def sample(self, keys, time):
        for (start, a), (end, b) in zip(keys, keys[1:]):
            if time <= end:
                t = (time - start) / (end - start)
                eased = t * t * (3 - 2 * t)
                return self.interpolate(a, b, eased)
        return self.poses[keys[-1][1]]


def track(keys, time):
    """Ease between (time, value) keys and hold the ends."""
    if time <= keys[0][0]:
        return keys[0][1]
    for (start, a), (end, b) in zip(keys, keys[1:]):
        if time <= end:
            return a + (b - a) * float(smooth((time - start) / (end - start)))
    return keys[-1][1]


class Gesture:
    """A timed pose-to-pose clip.

    poses lists (seconds, pose): a pose is held between two keys that name it, and the
    change between two different poses takes the whole, deliberately short, gap.
    tracks animate plant() and wave() amounts. hops lift the pet off the floor:
    (start, end, height, dx at the start, dx at the end, tilt at the top). The pet only
    moves sideways while it is in the air, so its paws never slide.
    """

    def __init__(self, poses, tracks=None, hops=(), loop=False):
        self.poses, self.tracks, self.hops, self.loop = poses, tracks or {}, hops, loop
        self.seconds = poses[-1][0]

    def frames(self):
        return min(63, round(self.seconds * FPS) + (0 if self.loop else 1))

    def pose(self, time):
        for (start, a), (end, b) in zip(self.poses, self.poses[1:]):
            if time <= end:
                return a, b, (time - start) / (end - start)
        return self.poses[-1][1], self.poses[-1][1], 1

    def flight(self, time):
        rise = dx = tilt = 0.0
        for start, end, height, dx0, dx1, peak in self.hops:
            if time >= end:
                dx = dx1
            elif time > start:
                p = (time - start) / (end - start)
                rise = height * sin(pi * p)
                dx = dx0 + (dx1 - dx0) * float(smooth(p))
                tilt = peak * sin(pi * p)
                break
            else:
                break
        return rise, dx, tilt


def sequence_for(kind):
    poses = pose_sheet(kind)
    poses["extended"] = transform(poses["extended"], y=-8)
    poses["gathered"] = transform(poses["gathered"], sx=0.97, y=1, angle=-2)
    return PoseSequence(poses)


def paw_rig(kind):
    """Shoulder pivot, paw center, reach and swing of the waving paw in the greet pose."""
    k = SCALE[kind]

    def place(x, y):
        return WIDTH / 2 + (x - WIDTH / 2) * k, FLOOR - (FLOOR - y) * k

    if kind == "shiba":
        return place(60, 158), place(40, 156), 9 * k, 14
    return place(104, 136), place(85, 115), 13 * k, 11


def gestures(kind):
    shiba = kind == "shiba"
    jump = 17 if shiba else 11
    squash = {"lift": -0.06, "widen": 0.045}
    land = {"lift": -0.055, "widen": 0.045}

    def keyed(*frames):
        """Turn (time, {param: value}) frames into per-parameter tracks."""
        names = {name for _, values in frames for name in values}
        return {name: [(t, values.get(name, 0.0)) for t, values in frames] for name in names}

    return {
        "greet": Gesture(
            [(0, "rest"), (0.12, "rest"), (0.22, "greet"), (1.06, "greet"),
             (1.16, "rest"), (1.4, "rest")],
            keyed((0, {}), (0.12, squash), (0.24, {"lift": 0.03}), (0.34, {"wave": -1}),
                  (0.5, {"wave": 1, "sway": 1.5}), (0.66, {"wave": -1}),
                  (0.82, {"wave": 1, "sway": -1}), (0.98, {}), (1.08, {"lift": -0.025}),
                  (1.2, {"lift": 0.015}), (1.4, {}))),
        "look": Gesture(
            [(0, "rest"), (0.12, "rest"), (0.24, "look"), (1.5, "look"),
             (1.62, "rest"), (1.9, "rest")],
            keyed((0, {}), (0.12, {"lift": -0.03, "widen": 0.02}), (0.26, {"lift": 0.025}),
                  (0.38, {}), (0.8, {"sway": 3}), (1.28, {"sway": -2.2}),
                  (1.5, {"lift": -0.02}), (1.64, {"lift": 0.015}), (1.9, {}))),
        "stretch": Gesture(
            [(0, "rest"), (0.14, "rest"), (0.26, "stretch"), (1.32, "stretch"),
             (1.44, "look"), (1.76, "look"), (1.88, "rest"), (2.12, "rest")],
            keyed((0, {}), (0.14, {"lift": -0.035, "widen": 0.025}), (0.28, {"lift": 0.02}),
                  (0.46, {}), (1.1, {"lift": -0.045, "widen": 0.05}), (1.3, {}),
                  (1.46, {"lift": 0.03}), (1.6, {"sway": 1.5}), (1.76, {}),
                  (1.9, {"lift": 0.015}), (2.12, {}))),
        "cheer": Gesture(
            [(0, "rest"), (0.16, "rest"), (0.24, "jump"), (0.54, "jump"), (0.62, "rest"),
             (0.98, "rest"), (1.08, "look"), (1.36, "look"), (1.46, "rest"), (1.6, "rest")],
            keyed((0, {}), (0.16, {"lift": -0.075, "widen": 0.055}), (0.26, {"lift": 0.03}),
                  (0.5, {}), (0.62, land), (0.74, {"lift": 0.02}), (0.86, {"lift": -0.008}),
                  (0.98, {}), (1.1, {"lift": 0.02}), (1.2, {}), (1.46, {}),
                  (1.52, {"lift": 0.01}), (1.6, {})),
            hops=[(0.2, 0.6, jump, 0, 0, 3)]),
    }


RUN_KEYS = [(0, "gathered"), (0.5, "extended"), (1, "gathered")]
IDLE_SECONDS, IDLE_FRAMES = 4.0, 48


def straight_rgba(pixels):
    alpha = np.clip(pixels[..., 3:4], 0, 1)
    rgb = np.clip(pixels[..., :3] / np.maximum(alpha, 1e-5), 0, 1)
    return Image.fromarray(np.uint8(np.round(np.concatenate((rgb, alpha), axis=2) * 255)), "RGBA")


def render_gesture(sequence, gesture, rig, time):
    start, end, progress = gesture.pose(time)
    pose = sequence.interpolate(start, end, float(smooth(progress)), blend=False)
    amount = lambda name: track(gesture.tracks[name], time) if name in gesture.tracks else 0.0
    if "greet" in (start, end):
        weight = 1 if start == end else (progress if end == "greet" else 1 - progress)
        pose = wave(pose, rig, amount("wave") * weight)
    pose = plant(pose, amount("lift"), amount("widen"), amount("sway"))
    return airborne(pose, *gesture.flight(time))


def bake(kind, clips):
    sequence = sequence_for(kind)
    destination = ROOT / "public/art" / kind
    destination.mkdir(exist_ok=True)
    still = sequence.poses["rest"]
    straight_rgba(still).save(destination / "rest.webp", quality=92, method=6)

    def save(clip, frames):
        strip = Image.new("RGBA", (WIDTH * len(frames), HEIGHT))
        for index, frame in enumerate(frames):
            strip.paste(straight_rgba(frame), (WIDTH * index, 0))
        strip.save(destination / f"{clip}.webp", quality=89, method=6)
        print(f"{kind} {clip}: {len(frames)} frames")

    idle = []
    for index in range(IDLE_FRAMES):
        phase = tau * index / IDLE_FRAMES
        breath = (1 - cos(phase)) / 2
        idle.append(plant(still, lift=0.02 * breath, widen=0.013 * breath, sway=0.7 * sin(phase)))
    save("idle", idle)
    clips["idle"] = {"frames": IDLE_FRAMES, "ms": round(IDLE_SECONDS * 1000)}

    count = clips["run"]["frames"]
    save("run", [sequence.sample(RUN_KEYS, index / count) for index in range(count)])

    rig = paw_rig(kind)
    for clip, gesture in gestures(kind).items():
        count = gesture.frames()
        save(clip, [render_gesture(sequence, gesture, rig, gesture.seconds * i / (count - 1))
                    for i in range(count)])
        clips[clip] = {"frames": count, "ms": round(gesture.seconds * 1000)}


if __name__ == "__main__":
    cv2.setNumThreads(4)
    clips = json.loads(CLIPS_FILE.read_text())
    for pet in ("shiba", "spitz"):
        bake(pet, clips)
    order = ("idle", "greet", "stretch", "cheer", "look", "run")
    CLIPS_FILE.write_text("{\n" + ",\n".join(
        f'  "{name}": {{ "frames": {clips[name]["frames"]}, "ms": {clips[name]["ms"]} }}'
        for name in order) + "\n}\n", newline="\n")
