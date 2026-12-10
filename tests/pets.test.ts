import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PET_KINDS } from '../shared/model';
import { hasPetClip, petBehavior, petClips, showcase } from '../src/components/petBehavior';

const art = (kind: string, clip: string) =>
  join(__dirname, '..', 'public', 'art', kind, `${clip}.webp`);

describe('pets', () => {
  it.each(PET_KINDS)('%s has every clip it plays, and its artwork', (kind) => {
    const { tricks, click, done, start, working } = petBehavior[kind];
    for (const clip of [
      'idle',
      'run',
      ...tricks,
      click,
      done,
      start,
      ...(working ? [working] : []),
    ])
      expect(hasPetClip(kind, clip), `${kind} ${clip}`).toBe(true);
    for (const clip of [...petClips(kind), 'rest'])
      expect(existsSync(art(kind, clip)), clip).toBe(true);
    expect(showcase(kind).length).toBeGreaterThanOrEqual(5);
  });
});
