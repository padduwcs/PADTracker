import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { PetKind } from '../../shared/model';
import { petBehavior, petClip, petClips } from './petBehavior';
import type { PetAction } from './usePetMotion';

export const petNames: Record<PetKind, string> = {
  otter: 'Rái cá',
  shiba: 'Shiba Tròn',
  spitz: 'Cún Trắng',
  dachshund: 'Lạp Xưởng',
};

export type PetDirection = 'left' | 'right';
const atlasPath = (kind: PetKind, clip: string) => `./art/${kind}/${clip}.webp`;
const decoded = new Map<string, Promise<void>>();

function decode(path: string) {
  const cached = decoded.get(path);
  if (cached) return cached;
  const image = new Image();
  image.src = path;
  const ready = image.decode().catch((error: unknown) => {
    decoded.delete(path);
    throw error;
  });
  decoded.set(path, ready);
  return ready;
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

/** Steps through a clip's atlas, one frame per cell, row by row. */
function useAtlas(kind: PetKind, clip: string, playId: string | number, animate: boolean) {
  const node = useRef<HTMLSpanElement>(null);
  const path = atlasPath(kind, clip);
  const [ready, setReady] = useState<string | null>(null);
  useEffect(() => {
    if (!animate) return;
    let alive = true;
    decode(path).then(
      () => alive && setReady(path),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [animate, path]);
  const playing = animate && ready === path;
  useEffect(() => {
    const sprite = node.current;
    if (!sprite) return;
    if (!playing) {
      sprite.style.backgroundSize = '100% 100%';
      sprite.style.backgroundPosition = '0 0';
      return;
    }
    const { frames, ms, cols, loop } = petClip(kind, clip);
    const rows = Math.ceil(frames / cols);
    sprite.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
    const start = performance.now();
    let shown = -1;
    let request = 0;
    const step = (now: number) => {
      const t = (now - start) / ms;
      const frame = loop
        ? Math.floor(t * frames) % frames
        : Math.min(frames - 1, Math.round(t * (frames - 1)));
      if (frame !== shown) {
        shown = frame;
        const col = frame % cols;
        const row = Math.floor(frame / cols);
        sprite.style.backgroundPosition = `${cols > 1 ? (col / (cols - 1)) * 100 : 0}% ${
          rows > 1 ? (row / (rows - 1)) * 100 : 0
        }%`;
        sprite.dataset.frame = String(frame);
      }
      if (loop || frame < frames - 1) request = requestAnimationFrame(step);
    };
    request = requestAnimationFrame(step);
    return () => cancelAnimationFrame(request);
  }, [playing, kind, clip, playId]);
  return { node, playing, path };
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
  const clip =
    animate && running ? 'run' : (action?.gesture ?? (workingClip ? behavior.working! : 'idle'));
  const sparks = clip === behavior.done;
  const notes = clip === 'music' || (working && clip === 'idle');
  const sleeping = clip === 'nap';
  const playId = clip === 'run' ? 'run' : (action?.id ?? clip);
  usePreload(kind, animate);
  const { node, playing, path } = useAtlas(kind, clip, playId, animate);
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
          style={{ backgroundImage: `url(${playing ? path : atlasPath(kind, 'rest')})` }}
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
