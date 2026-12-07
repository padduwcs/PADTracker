import type { DailyTask, Snapshot } from '../shared/model';
import type { Confirm, Run } from './types';

/** Adds a library task to today and returns the id of the new part (null if it failed). */
export async function addFromLibrary(
  state: Snapshot,
  run: Run,
  libraryId: string,
  index?: number,
): Promise<string | null> {
  const before = new Set(state.tasks.map((t) => t.id));
  const next = await run({
    type: 'daily.add',
    libraryId,
    ...(index === undefined ? {} : { index }),
  });
  return next?.tasks.find((t) => !before.has(t.id))?.id ?? null;
}

/**
 * The part of a library task to take out of today when the user asks to remove "one":
 * the last one with no recorded time (most likely the mistaken click), else the last one.
 */
export function partToRemove(state: Snapshot, libraryId: string): DailyTask | undefined {
  const parts = state.tasks
    .filter((t) => t.date === state.today && !t.removed && t.libraryId === libraryId)
    .sort((a, b) => a.position - b.position);
  const idle = parts.filter((t) => !t.elapsed && state.active?.taskId !== t.id);
  return idle.at(-1) ?? parts.at(-1);
}

/** Takes one part out of today: at once if it has no time yet, otherwise after asking. */
export function removeOnePart(
  state: Snapshot,
  run: Run,
  confirm: Confirm,
  libraryId: string,
  name: string,
) {
  const part = partToRemove(state, libraryId);
  if (!part) return;
  if (!part.elapsed && state.active?.taskId !== part.id) {
    void run({ type: 'daily.remove', id: part.id });
    return;
  }
  confirm({
    title: `Bỏ ${name} khỏi hôm nay?`,
    detail: 'Thời gian đã ghi vẫn được giữ trong lịch sử.',
    action: () => run({ type: 'daily.remove', id: part.id }),
  });
}
