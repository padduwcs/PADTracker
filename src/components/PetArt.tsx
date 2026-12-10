import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { PetKind } from '../../shared/model';
import { hasPetClip, petBehavior, petClip, petClips } from './petBehavior';
import type { PetAction } from './usePetMotion';

export const petNames: Record<PetKind, string> = {
  otter: 'Rái cá',
  shiba: 'Shiba Tròn',
  spitz: 'Cún Trắng',
  dachshund: 'Lạp Xưởng',
  hedgehog: 'Nhím',
  cat: 'Mèo Tam Thể',
  rabbit: 'Thỏ Tai Cụp',
  redpanda: 'Gấu Trúc Đỏ',
};

export type PetDirection = 'left' | 'right';
const atlasPath = (kind: PetKind, clip: string) => `./art/${kind}/${clip}.webp`;
const decoded = new Map<string, Promise<void>>();
/** Decoded atlases, held so the browser keeps their pixels ready for the next play. */
const ready = new Map<string, HTMLImageElement>();

function decode(path: string) {
  const cached = decoded.get(path);
  if (cached) return cached;
  const image = new Image();
  image.src = path;
  const done = image.decode().then(
    () => {
      ready.set(path, image);
    },
    (error: unknown) => {
      decoded.delete(path);
      throw error;
    },
  );
  decoded.set(path, done);
  return done;
}

/** Decode the pet's everyday clips first, then its gestures, so a gesture starts at once. */
function usePreload(kind: PetKind, animate: boolean) {
  useEffect(() => {
    if (!animate) return;
    let alive = true;
    const { working } = petBehavior[kind];
    const first = ['idle', 'run', ...(working ? [working] : [])];
    const rest = petClips(kind).filter((clip) => !first.includes(clip));
    void (async () => {
      for (const clip of [...first, ...rest]) {
        if (!alive) return;
        await decode(atlasPath(kind, clip)).catch(() => {});
      }
    })();
    return () => {
      alive = false;
    };
  }, [animate, kind]);
}

function framePosition(frame: number, cols: number, rows: number) {
  const col = frame % cols;
  const row = Math.floor(frame / cols);
  return `${cols > 1 ? (col / (cols - 1)) * 100 : 0}% ${rows > 1 ? (row / (rows - 1)) * 100 : 0}%`;
}

/**
 * Steps through a clip's atlas, one frame per cell, row by row. The first frame is part of
 * the render, so a new clip never shows its whole sheet or a blank box for a moment.
 */
function useAtlas(kind: PetKind, clip: string, playId: string | number, animate: boolean) {
  const node = useRef<HTMLSpanElement>(null);
  const path = atlasPath(kind, clip);
  const [, loaded] = useState(0);
  const playing = animate && ready.has(path);
  useEffect(() => {
    if (!animate || ready.has(path)) return;
    let alive = true;
    decode(path).then(
      () => alive && loaded((n) => n + 1),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [animate, path]);
  const { frames, ms, cols, loop } = petClip(kind, clip);
  const rows = Math.ceil(frames / cols);
  useLayoutEffect(() => {
    const sprite = node.current;
    if (!sprite || !playing) return;
    const start = performance.now();
    let shown = 0;
    let request = 0;
    sprite.style.backgroundPosition = framePosition(0, cols, rows);
    sprite.dataset.frame = '0';
    const step = (now: number) => {
      const t = (now - start) / ms;
      const frame = loop
        ? Math.floor(t * frames) % frames
        : Math.min(frames - 1, Math.floor(t * frames));
      if (frame !== shown) {
        shown = frame;
        sprite.style.backgroundPosition = framePosition(frame, cols, rows);
        sprite.dataset.frame = String(frame);
      }
      if (loop || frame < frames - 1) request = requestAnimationFrame(step);
    };
    request = requestAnimationFrame(step);
    return () => cancelAnimationFrame(request);
  }, [playing, path, playId, frames, ms, cols, rows, loop]);
  const style: CSSProperties = playing
    ? {
        backgroundImage: `url(${path})`,
        backgroundSize: `${cols * 100}% ${rows * 100}%`,
        backgroundPosition: '0% 0%',
      }
    : {
        backgroundImage: `url(${atlasPath(kind, 'rest')})`,
        backgroundSize: '100% 100%',
        backgroundPosition: '0% 0%',
      };
  return { node, playing, style };
}

export default function PetArt({
  kind,
  action = null,
  working = false,
  animate = true,
  running = null,
  facing,
}: {
  kind: PetKind;
  action?: PetAction | null;
  working?: boolean;
  animate?: boolean;
  running?: PetDirection | null;
  facing?: PetDirection;
}) {
  const behavior = petBehavior[kind];
  const workingClip = working && behavior.working;
  const gesture = action && hasPetClip(kind, action.gesture) ? action.gesture : null;
  const clip = animate && running ? 'run' : (gesture ?? (workingClip ? behavior.working! : 'idle'));
  const sparks = clip === behavior.done;
  const notes = clip === 'music' || (working && clip === 'idle');
  const sleeping = clip === 'nap';
  const playId = clip === 'run' ? 'run' : gesture ? action!.id : clip;
  usePreload(kind, animate);
  const { node, playing, style } = useAtlas(kind, clip, playId, animate);
  return (
    <span
      className="pet-art"
      data-pet-kind={kind}
      data-pet-motion={clip === 'idle' && working ? 'working' : clip}
      data-facing={running ?? facing}
      data-animate={animate}
      aria-hidden="true"
      style={{ '--motion-time': `${petClip(kind, clip).ms}ms` } as CSSProperties}
    >
      <span className="pet-motion" key={playId}>
        <span
          ref={node}
          className={`pet-sprite pet-atlas ${playing ? 'has-atlas' : ''}`}
          style={style}
        />
        {animate && (sparks || notes) && (
          <span className={`pet-effects ${sparks ? 'pet-sparks' : 'pet-notes'}`}>
            <img src={sparks ? './art/clay/spark.webp' : './art/clay/icons/music.webp'} alt="" />
            <img src={sparks ? './art/clay/spark.webp' : './art/clay/icons/music.webp'} alt="" />
          </span>
        )}
      </span>
      {animate && sleeping && (
        <span className="pet-zzz" key={`zzz-${playId}`}>
          <span>z</span>
          <span>z</span>
          <span>z</span>
        </span>
      )}
    </span>
  );
}
