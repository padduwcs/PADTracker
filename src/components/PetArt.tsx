import { useEffect, useState, type CSSProperties } from 'react';
import type { PetKind } from '../../shared/model';
import type { PetAction } from './usePetMotion';
import clips from './petClips.json';

export const petNames: Record<PetKind, string> = {
  otter: 'Rái cá',
  shiba: 'Shiba vàng',
};

type Clip = keyof typeof clips;
const otterImage = './art/clay/otter.webp';
const shibaImage = (clip: Clip | 'rest') => `./art/shiba/${clip}.webp`;
const shibaAtlases = new Map<Clip, Promise<void>>();

function preloadShiba(clip: Clip) {
  const cached = shibaAtlases.get(clip);
  if (cached) return cached;
  const image = new Image();
  image.src = shibaImage(clip);
  const ready = image.decode().catch((error: unknown) => {
    shibaAtlases.delete(clip);
    throw error;
  });
  shibaAtlases.set(clip, ready);
  return ready;
}

function useShibaAtlas(animate: boolean) {
  const [atlasReady, setAtlasReady] = useState(false);
  useEffect(() => {
    if (!animate) return;
    let alive = true;
    void Promise.all((Object.keys(clips) as Clip[]).map(preloadShiba)).then(
      () => {
        if (alive) setAtlasReady(true);
      },
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [animate]);
  return animate && atlasReady;
}

export default function PetArt({
  kind,
  action = null,
  working = false,
  animate = true,
}: {
  kind: PetKind;
  action?: PetAction | null;
  working?: boolean;
  animate?: boolean;
}) {
  const clip = action?.gesture ?? 'idle';
  const sparks = clip === 'cheer';
  const notes = clip === 'dance' || (working && clip === 'idle');
  const effect = sparks ? './art/clay/spark.webp' : './art/clay/icons/music.webp';
  const useAtlas = useShibaAtlas(kind === 'shiba' && animate);
  return (
    <span
      className="pet-art"
      data-pet-kind={kind}
      data-pet-motion={clip === 'idle' && working ? 'working' : clip}
      data-animate={animate}
      aria-hidden="true"
      style={{ '--motion-time': `${clips[clip].ms}ms` } as CSSProperties}
    >
      <span className="pet-motion" key={action?.id ?? 'idle'}>
        {kind === 'shiba' ? (
          <span
            className={`pet-sprite shiba-sprite ${useAtlas ? 'has-atlas' : ''}`}
            style={
              {
                backgroundImage: `url(${shibaImage(useAtlas ? clip : 'rest')})`,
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
