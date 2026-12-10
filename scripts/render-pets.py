"""Bake the Shiba and Cún Trắng sprite strips from the approved clay poses.

Run with Python, NumPy, Pillow, and opencv-python-headless.
"""

import json
from math import cos, radians, sin, tau
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CLIPS = json.loads((ROOT / "src/components/petClips.json").read_text())
WIDTH, HEIGHT, FLOOR = 256, 196, 183
POSES = ("stretch", "greet", "look", "extended", "gathered", "jump")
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
    poses = {"rest": arrange(still, **({"width": 202} if dog else {"height": 137}))}
    for i, name in enumerate(POSES):
        x, y = i % 3 * cell_w, i // 3 * cell_h
        cell = sheet.crop((x, y, x + cell_w, y + cell_h))
        size = (
            {"width": (210, 202, 196, 206, 200, 197)[i]} if dog
            else {"height": (109, 137, 138, 111, 113, 136)[i]}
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

    def interpolate(self, start, end, progress):
        a, b = self.poses[start], self.poses[end]
        if start == end or progress == 0:
            return a
        if progress == 1:
            return b

        def warp(image, flow, amount):
            x = GRID_X - flow[..., 0] * amount
            y = GRID_Y - flow[..., 1] * amount
            offset = cv2.remap(flow, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            return cv2.remap(image, GRID_X - offset[..., 0] * amount,
                             GRID_Y - offset[..., 1] * amount, cv2.INTER_LINEAR)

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


def sequence_for(kind):
    poses = pose_sheet(kind)
    poses["crouch"] = transform(poses["rest"], sx=1.054, sy=0.91)
    poses["lift"] = transform(poses["jump"], angle=3)
    poses["wave_end"] = transform(poses["greet"], x=-3, angle=3)
    poses["dance_left"] = transform(poses["rest"], x=-11, y=-8, sy=1.026, angle=6)
    poses["dance_right"] = transform(poses["rest"], x=11, y=-9, sy=1.015, angle=-6)
    poses["dance_paw"] = transform(poses["greet"], x=-8, y=-5, angle=4)
    poses["extended"] = transform(poses["extended"], y=-8)
    poses["gathered"] = transform(poses["gathered"], sx=0.97, y=1, angle=-2)
    return PoseSequence(poses)


KEYS = {
    "stretch": [(0, "rest"), (0.19, "look"), (0.40, "stretch"),
                (0.62, "stretch"), (0.89, "look"), (1, "rest")],
    "greet": [(0, "rest"), (0.26, "greet"), (0.43, "wave_end"),
              (0.59, "greet"), (0.72, "wave_end"), (1, "rest")],
    "look": [(0, "rest"), (0.32, "look"), (0.63, "look"), (1, "rest")],
    "dance": [(0, "rest"), (0.10, "crouch"), (0.22, "dance_left"), (0.34, "rest"),
              (0.49, "dance_right"), (0.62, "rest"), (0.76, "dance_paw"), (1, "rest")],
    "cheer": [(0, "rest"), (0.17, "crouch"), (0.40, "lift"),
              (0.48, "lift"), (0.73, "crouch"), (0.89, "look"), (1, "rest")],
    "run": [(0, "gathered"), (0.5, "extended"), (1, "gathered")],
}


def straight_rgba(pixels):
    alpha = np.clip(pixels[..., 3:4], 0, 1)
    rgb = np.clip(pixels[..., :3] / np.maximum(alpha, 1e-5), 0, 1)
    return Image.fromarray(np.uint8(np.round(np.concatenate((rgb, alpha), axis=2) * 255)), "RGBA")


def bake(kind):
    sequence = sequence_for(kind)
    destination = ROOT / "public/art" / kind
    destination.mkdir(exist_ok=True)
    still = sequence.poses["rest"]
    straight_rgba(still).save(destination / "rest.webp", quality=92, method=6)
    for clip, config in CLIPS.items():
        count = config["frames"]
        strip = Image.new("RGBA", (WIDTH * count, HEIGHT))
        for index in range(count):
            time = index / (count if clip in ("idle", "run") else count - 1)
            if clip == "idle":
                breath = (1 - cos(tau * time)) / 2
                pose = transform(still, sx=1 - 0.012 * breath, sy=1 + 0.023 * breath,
                                 angle=0.43 * sin(tau * time))
            else:
                pose = sequence.sample(KEYS[clip], time)
                if clip == "cheer":
                    jump = max(0, min(1, (time - 0.17) / 0.56))
                    rise = (25 if kind == "shiba" else 19) * sin(np.pi * jump)
                    pose = transform(pose, y=-rise)
            strip.paste(straight_rgba(pose), (WIDTH * index, 0))
        strip.save(destination / f"{clip}.webp", quality=89, method=6)
        print(f"{kind} {clip}: {count} frames")


if __name__ == "__main__":
    cv2.setNumThreads(4)
    for pet in ("shiba", "spitz"):
        bake(pet)
