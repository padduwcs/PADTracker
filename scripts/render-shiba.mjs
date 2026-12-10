import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Bake the matched clay poses into the sprite strips used by the renderer.
const root = join(import.meta.dirname, '..');
const clips = JSON.parse(readFileSync(join(root, 'src/components/petClips.json'), 'utf8'));
const texture = { width: 630, height: 430, x: 315, y: 412 };
const frame = { width: 256, height: 196, x: 128, y: 184, scale: 0.345 };

const neutral = { x: 0, y: 0, scaleX: 1, scaleY: 1, tilt: 0, tail: 0, bow: 0, paw: 0 };
const timelines = {
  greet: [
    [0, {}],
    [0.14, { scaleX: 1.02, scaleY: 0.98, tilt: 0.025 }],
    [0.34, { x: -3, tilt: -0.035, tail: 2, paw: 1 }],
    [0.47, { x: -3, tilt: -0.02, tail: -2, paw: 0.88 }],
    [0.62, { x: -3, tilt: -0.046, tail: 2, paw: 1 }],
    [0.89, { x: 1, scaleY: 0.988, paw: 0.05 }],
    [1, {}],
  ],
  dance: [
    [0, {}],
    [0.08, { scaleX: 1.035, scaleY: 0.96, tilt: 0.04 }],
    [0.21, { x: -12, y: -11, tilt: -0.11, scaleY: 1.05, tail: 4 }],
    [0.32, { x: -12, scaleX: 1.065, scaleY: 0.95, tilt: -0.045, tail: 1 }],
    [0.44, { x: 9, y: -14, tilt: 0.11, scaleY: 1.035, tail: -4 }],
    [0.55, { x: 11, scaleX: 1.043, scaleY: 0.94, tilt: 0.04, tail: -2 }],
    [0.7, { x: -9, y: -16, tilt: -0.09, tail: 5, paw: 0.86 }],
    [0.81, { x: -7, scaleX: 1.047, scaleY: 0.955, tilt: -0.04, tail: 1, paw: 0.3 }],
    [0.92, { x: 3, y: -5, tilt: 0.045, tail: -2 }],
    [1, {}],
  ],
  stretch: [
    [0, {}],
    [0.24, { x: -4, scaleX: 1.05, scaleY: 0.98, tilt: -0.035, tail: 3, bow: 0.5 }],
    [0.43, { x: -5, scaleX: 1.1, scaleY: 0.96, tilt: -0.065, tail: 5, bow: 1 }],
    [0.54, { x: -5, scaleX: 1.1, scaleY: 0.96, tilt: -0.06, tail: 2, bow: 0.96 }],
    [0.77, { x: 1, scaleX: 0.98, scaleY: 1.048, tilt: 0.028, tail: -3 }],
    [0.91, { scaleY: 0.985 }],
    [1, {}],
  ],
  cheer: [
    [0, {}],
    [0.15, { scaleX: 1.081, scaleY: 0.89, tail: -3 }],
    [0.24, { y: -12, scaleX: 0.981, scaleY: 1.085, tilt: -0.049, tail: 1 }],
    [0.41, { x: 4, y: -34, scaleY: 1.018, tilt: -0.08, tail: 5, paw: 0.83 }],
    [0.49, { x: 6, y: -34, tilt: -0.051, tail: 3, paw: 0.8 }],
    [0.68, { x: 9, y: -3, scaleY: 1.03, tilt: 0.033, tail: -3 }],
    [0.73, { x: 6, scaleX: 1.078, scaleY: 0.92, tilt: 0.019, tail: -4 }],
    [0.88, { x: 2, y: -5, scaleY: 1.022, tilt: -0.019, tail: 2 }],
    [1, {}],
  ],
};

function ffmpeg(args, input) {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    input,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr.toString());
  return result.stdout;
}

function readPose(pose) {
  const path = join(root, `scripts/art/shiba-${pose}.webp`);
  const pixels = ffmpeg(['-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1']);
  if (pixels.length !== texture.width * texture.height * 4) {
    throw new Error(`Unexpected texture size in ${path}`);
  }
  return pixels;
}

function saveImage(file, pixels, width, height) {
  ffmpeg(
    [
      '-f',
      'rawvideo',
      '-pixel_format',
      'rgba',
      '-video_size',
      `${width}x${height}`,
      '-i',
      'pipe:0',
      '-frames:v',
      '1',
      '-c:v',
      'libwebp',
      '-quality',
      '91',
      '-compression_level',
      '6',
      '-pix_fmt',
      'yuva420p',
      join(root, 'public/art/shiba', file),
    ],
    pixels,
  );
}

function smoothstep(from, to, value) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

function poseAt(clip, time) {
  if (clip === 'idle') {
    const cycle = 2 * Math.PI * time;
    const breath = (1 - Math.cos(cycle)) / 2;
    return {
      ...neutral,
      scaleX: 1 - 0.013 * breath,
      scaleY: 1 + 0.024 * breath,
      tail: 2.8 * Math.sin(cycle),
    };
  }
  const keys = timelines[clip];
  const afterIndex = keys.findIndex(([at]) => at >= time && at > 0);
  const [start, startPose] = keys[afterIndex - 1];
  const [end, endPose] = keys[afterIndex];
  const mix = smoothstep(start, end, time);
  const pose = { ...neutral, ...startPose };
  for (const key of Object.keys(neutral)) {
    const endValue = endPose[key] ?? neutral[key];
    pose[key] += mix * (endValue - pose[key]);
  }
  return pose;
}

// Sample premultiplied color so a moving edge never borrows RGB from transparent pixels.
function sample(pixels, x, y, color) {
  const sx = texture.x + x / frame.scale;
  const sy = texture.y + y / frame.scale;
  const left = Math.floor(sx);
  const top = Math.floor(sy);
  color.fill(0);
  if (left < 0 || top < 0 || left >= texture.width - 1 || top >= texture.height - 1) return;
  for (let dy = 0; dy < 2; dy++) {
    const weightY = dy ? sy - top : 1 - (sy - top);
    for (let dx = 0; dx < 2; dx++) {
      const weightX = dx ? sx - left : 1 - (sx - left);
      const index = 4 * ((top + dy) * texture.width + left + dx);
      const weightedAlpha = (pixels[index + 3] / 255) * weightX * weightY;
      color[3] += weightedAlpha;
      for (let c = 0; c < 3; c++) color[c] += pixels[index + c] * weightedAlpha;
    }
  }
}

function bakeFrame(rest, wave, pose, atlas, stride, cell) {
  const cos = Math.cos(pose.tilt);
  const sin = Math.sin(pose.tilt);
  const color = new Float64Array(4);
  const lifted = new Float64Array(4);
  for (let py = 0; py < frame.height; py++) {
    for (let px = 0; px < frame.width; px++) {
      const dx = px - frame.x - pose.x;
      const dy = py - frame.y - pose.y;
      let x = (cos * dx + sin * dy) / pose.scaleX;
      let y = (-sin * dx + cos * dy) / pose.scaleY;

      // The tip follows the body's weight shift while the tail stays attached at its base.
      const tailWeight = smoothstep(42, 69, x) * (1 - smoothstep(-112, -88, y));
      x -= tailWeight * pose.tail;
      y += tailWeight * Math.abs(pose.tail) * 0.38;

      // The forequarters lower and slide out during a play bow, with the paws still planted.
      const front = 1 - smoothstep(-66, 15, x);
      const abovePaws = 1 - smoothstep(-45, -4, y);
      y -= 14 * pose.bow * front * abovePaws;
      x += 5 * pose.bow * front;

      const waveArea = smoothstep(-8, 7, x) * (1 - smoothstep(55, 72, x)) * smoothstep(-57, -41, y);
      const blend = pose.paw * waveArea;
      // Carry both textures toward the same intermediate paw position before blending them.
      const pawDistance = Math.hypot((x - (27 - 6 * pose.paw)) / 28, (y + 12 + 9 * pose.paw) / 30);
      const pawWeight = 1 - smoothstep(0.22, 1, pawDistance);
      sample(rest, x + 6 * blend * pawWeight, y + 9 * blend * pawWeight, color);
      if (blend > 0) {
        const settle = (1 - pose.paw) * pawWeight;
        sample(wave, x - 6 * settle, y - 9 * settle, lifted);
        for (let c = 0; c < 4; c++) color[c] += blend * (lifted[c] - color[c]);
      }
      if (color[3] < 1 / 255) continue;
      const target = 4 * (py * stride + cell * frame.width + px);
      for (let c = 0; c < 3; c++) atlas[target + c] = Math.round(color[c] / color[3]);
      atlas[target + 3] = Math.round(color[3] * 255);
    }
  }
}

const rest = readPose('rest');
const wave = readPose('wave');
const still = Buffer.alloc(frame.width * frame.height * 4);
bakeFrame(rest, wave, neutral, still, frame.width, 0);
saveImage('rest.webp', still, frame.width, frame.height);

for (const [clip, { frames }] of Object.entries(clips)) {
  const width = frame.width * frames;
  const atlas = Buffer.alloc(width * frame.height * 4);
  for (let i = 0; i < frames; i++) {
    const time = i / (clip === 'idle' ? frames : frames - 1);
    bakeFrame(rest, wave, poseAt(clip, time), atlas, width, i);
  }
  saveImage(`${clip}.webp`, atlas, width, frame.height);
  console.log(`Shiba ${clip}: ${frames} frames`);
}
