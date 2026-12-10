import { useEffect, useState, type CSSProperties } from 'react';
import type { PetKind } from '../../shared/model';
import type { PetAction } from './usePetMotion';
import clips from './petClips.json';

export const petNames: Record<PetKind, string> = {
  otter: 'Rái cá',
  shiba: 'Shiba Tròn',
  spitz: 'Cún Trắng',
};

export type PetDirection = 'left' | 'right';
type Clip = keyof typeof clips;
type SpritePet = Exclude<PetKind, 'otter'>;
const otterImage = './art/clay/otter.webp';
const spriteImage = (kind: SpritePet, clip: Clip | 'rest') => `./art/${kind}/${clip}.webp`;
const loadedAtlases = new Map<string, Promise<void>>();

function preloadAtlas(kind: SpritePet, clip: Clip) {
  const path = spriteImage(kind, clip);
  const cached = loadedAtlases.get(path);
  if (cached) return cached;
  const image = new Image();
  image.src = path;
  const ready = image.decode().catch((error: unknown) => {
    loadedAtlases.delete(path);
    throw error;
  });
  loadedAtlases.set(path, ready);
  return ready;
}

function useSpriteAtlases(kind: PetKind, animate: boolean) {
  const [readyKind, setReadyKind] = useState<PetKind | null>(null);
  useEffect(() => {
    if (!animate || kind === 'otter') return;
    let alive = true;
    void Promise.all((Object.keys(clips) as Clip[]).map((clip) => preloadAtlas(kind, clip))).then(
      () => {
        if (alive) setReadyKind(kind);
      },
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [animate, kind]);
  return animate && readyKind === kind;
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
  const clip = animate && running ? 'run' : (action?.gesture ?? 'idle');
  const sparks = clip === 'cheer';
  const notes = clip === 'dance' || (working && clip === 'idle');
  const effect = sparks ? './art/clay/spark.webp' : './art/clay/icons/music.webp';
  const useAtlas = useSpriteAtlases(kind, animate);
  return (
    <span
      className="pet-art"
      data-pet-kind={kind}
      data-pet-motion={clip === 'idle' && working ? 'working' : clip}
      data-facing={running ?? facing}
      data-animate={animate}
      aria-hidden="true"
      style={{ '--motion-time': `${clips[clip].ms}ms` } as CSSProperties}
    >
      <span className="pet-motion" key={clip === 'run' ? 'run' : (action?.id ?? 'idle')}>
        {kind !== 'otter' ? (
          <span
            className={`pet-sprite pet-atlas ${useAtlas ? 'has-atlas' : ''}`}
            style={
              {
                backgroundImage: `url(${spriteImage(kind, useAtlas ? clip : 'rest')})`,
                '--frames': useAtlas ? clips[clip].frames : 1,
              } as CSSProperties
            }
          />
        ) : (
          <span className="pet-sprite otter-motion">
            <img className="otter-body" src={otterImage} alt="" draggable={false} />
            <img className="otter-head" src={otterImage} alt="" draggable={false} />
          </span>
        )}
        {animate && (sparks || notes) && (
          <span className={`pet-effects ${sparks ? 'pet-sparks' : 'pet-notes'}`}>
            <img src={effect} alt="" draggable={false} />
            <img src={effect} alt="" draggable={false} />
          </span>
        )}
      </span>
    </span>
  );
}
