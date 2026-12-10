import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { PetKind } from '../../shared/model';
import { petBehavior, petClip, showcase, type PetEvent } from './petBehavior';

const motionPreference = '(prefers-reduced-motion: reduce)';
export type PetAction = { gesture: string; id: number; kind: PetKind };

function watchMotionPreference(change: () => void) {
  const media = window.matchMedia(motionPreference);
  media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
}

function reducedMotion() {
  return window.matchMedia(motionPreference).matches;
}

export function usePetMotion({
  kind,
  enabled = true,
  ambient = false,
}: {
  kind: PetKind;
  enabled?: boolean;
  ambient?: boolean;
}) {
  const reduce = useSyncExternalStore(watchMotionPreference, reducedMotion);
  const canAnimate = enabled && !reduce;
  const [action, setAction] = useState<PetAction | null>(null);
  const serial = useRef(0);
  const nextTrick = useRef(0);
  const nextShowcase = useRef(0);
  const stop = useCallback(() => setAction(null), []);

  useEffect(() => {
    nextTrick.current = 0;
    nextShowcase.current = 0;
    setAction(null);
  }, [kind]);

  const play = useCallback(
    (gesture: string) => {
      if (!canAnimate) return;
      const request = { gesture, id: ++serial.current, kind };
      const celebration = petBehavior[kind].done;
      // A celebration is not cut short by anything but another celebration.
      setAction((current) =>
        current?.kind === kind && current.gesture === celebration && gesture !== celebration
          ? current
          : request,
      );
    },
    [canAnimate, kind],
  );
  const react = useCallback((event: PetEvent) => play(petBehavior[kind][event]), [kind, play]);
  const playNext = useCallback(() => {
    const gestures = showcase(kind);
    play(gestures[nextShowcase.current++ % gestures.length]);
  }, [kind, play]);
  const playTrick = useCallback(() => {
    const { tricks } = petBehavior[kind];
    play(tricks[nextTrick.current++ % tricks.length]);
  }, [kind, play]);

  // A gesture belongs to the pet that started it: switching pets drops it at once,
  // before the new pet tries to play a clip it does not have.
  const current = canAnimate && action?.kind === kind ? action : null;

  useEffect(() => {
    if (!canAnimate) {
      setAction(null);
      return;
    }
    if (!action) return;
    if (action.kind !== kind) {
      setAction(null);
      return;
    }
    const timer = setTimeout(
      () => setAction((current) => (current === action ? null : current)),
      petClip(kind, action.gesture).ms,
    );
    return () => clearTimeout(timer);
  }, [action, canAnimate, kind]);

  useEffect(() => {
    if (!ambient || !canAnimate || action) return;
    const timer = setTimeout(playTrick, nextTrick.current === 0 ? 7000 : 12000);
    return () => clearTimeout(timer);
  }, [action, ambient, canAnimate, playTrick]);

  return { action: current, canAnimate, play, react, playNext, stop };
}
