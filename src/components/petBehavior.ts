import type { PetKind } from '../../shared/model';
import clips from './petClips.json';

export interface PetClip {
  frames: number;
  ms: number;
  /** Frames per row of the atlas. */
  cols: number;
  loop?: boolean;
}

export type PetEvent = 'click' | 'done' | 'start';

interface PetBehavior {
  /** Gestures the pet plays by itself while idle, in turn. */
  tricks: readonly string[];
  /** Gestures for being clicked, finishing a task and starting the timer. */
  click: string;
  done: string;
  start: string;
  /** A looping clip that replaces the idle breathing while a task timer runs. */
  working?: string;
}

/**
 * Each pet only does what suits its kind: the round Shiba lies like a loaf and rolls, the
 * spitz spins and shakes out its fluff, the otter grooms and listens to music, the
 * dachshund sniffs and digs, the hedgehog curls into a ball, the calico cat waves like a
 * lucky cat and bats at toys, the lop bunny washes its ears and binkies, and the red panda
 * hugs its tail and stands up tall.
 */
export const petBehavior: Record<PetKind, PetBehavior> = {
  otter: {
    tricks: ['groom', 'headphones', 'look', 'stretch'],
    click: 'greet',
    done: 'cheer',
    start: 'headphones',
    working: 'music',
  },
  shiba: {
    tricks: ['wag', 'stretch', 'look', 'yawn', 'roll', 'nap'],
    click: 'greet',
    done: 'cheer',
    start: 'wag',
  },
  spitz: {
    tricks: ['shake', 'look', 'scratch', 'stretch', 'greet'],
    click: 'beg',
    done: 'spin',
    start: 'greet',
  },
  dachshund: {
    tricks: ['sniff', 'look', 'dig', 'stretch', 'nap'],
    click: 'greet',
    done: 'cheer',
    start: 'greet',
  },
  hedgehog: {
    tricks: ['sniff', 'look', 'curl', 'stretch', 'nap'],
    click: 'greet',
    done: 'cheer',
    start: 'sniff',
  },
  cat: {
    tricks: ['groom', 'look', 'swat', 'stretch', 'nap'],
    click: 'greet',
    done: 'cheer',
    start: 'stretch',
  },
  rabbit: {
    tricks: ['sniff', 'groom', 'look', 'nap'],
    click: 'greet',
    done: 'cheer',
    start: 'sniff',
  },
  redpanda: {
    tricks: ['look', 'groom', 'hug', 'stretch', 'nap'],
    click: 'greet',
    done: 'cheer',
    start: 'stretch',
  },
};

/** Every gesture of a pet once, for "Thử động tác" and the pet's play button. */
export function showcase(kind: PetKind): string[] {
  const { tricks, click, done, start } = petBehavior[kind];
  return [...new Set([click, ...tricks, start, done])];
}

export function hasPetClip(kind: PetKind, clip: string): boolean {
  return Object.hasOwn((clips as Record<PetKind, Record<string, PetClip>>)[kind], clip);
}

/** A clip's timing; a clip the pet does not have falls back to its idle loop. */
export function petClip(kind: PetKind, clip: string): PetClip {
  const own = (clips as Record<PetKind, Record<string, PetClip>>)[kind];
  return own[clip] ?? own.idle;
}

export function petClips(kind: PetKind): string[] {
  return Object.keys((clips as Record<PetKind, Record<string, PetClip>>)[kind]);
}
