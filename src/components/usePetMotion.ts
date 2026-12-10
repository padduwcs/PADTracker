import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import clips from './petClips.json';

const motionPreference = '(prefers-reduced-motion: reduce)';
const tricks = ['dance', 'stretch', 'greet', 'look'] as const;
type PetGesture = Exclude<keyof typeof clips, 'idle' | 'run'>;
export type PetAction = { gesture: PetGesture; id: number };

function watchMotionPreference(change: () => void) {
  const media = window.matchMedia(motionPreference);
  media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
}

function reducedMotion() {
  return window.matchMedia(motionPreference).matches;
}

export function usePetMotion({ enabled = true, ambient = false } = {}) {
  const reduce = useSyncExternalStore(watchMotionPreference, reducedMotion);
  const canAnimate = enabled && !reduce;
  const [action, setAction] = useState<PetAction | null>(null);
  const serial = useRef(0);
  const nextTrick = useRef(0);
  const stop = () => setAction(null);

  const play = useCallback(
    (gesture: PetGesture) => {
      if (!canAnimate) return;
      const request = { gesture, id: ++serial.current };
      setAction((current) =>
        current?.gesture === 'cheer' && gesture !== 'cheer' ? current : request,
      );
    },
    [canAnimate],
  );
  const playNext = useCallback(() => {
    play(tricks[nextTrick.current++ % tricks.length]);
  }, [play]);

  useEffect(() => {
    if (!canAnimate) {
      setAction(null);
      return;
    }
    if (!action) return;
    const timer = setTimeout(
      () => setAction((current) => (current === action ? null : current)),
      clips[action.gesture].ms,
    );
    return () => clearTimeout(timer);
  }, [action, canAnimate]);

  useEffect(() => {
    if (!ambient || !canAnimate || action) return;
    const timer = setTimeout(playNext, nextTrick.current === 0 ? 7000 : 12000);
    return () => clearTimeout(timer);
  }, [action, ambient, canAnimate, playNext]);

  return { action: canAnimate ? action : null, canAnimate, play, playNext, stop };
}
