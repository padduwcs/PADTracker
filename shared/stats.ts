import { dayDate, dateKey, wholeSeconds, type Snapshot } from './model';
export interface TimeRange {
  start: string;
  end: string;
}
export function rangeFor(
  period: 'day' | 'week' | 'month' | 'all' | 'custom',
  anchor: string,
  state: Snapshot,
): TimeRange {
  const start = dayDate(anchor);
  const end = dayDate(anchor);
  if (period === 'week') {
    const offset = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - offset);
    end.setTime(start.getTime());
    end.setDate(end.getDate() + 6);
  }
  if (period === 'month') {
    start.setDate(1);
    end.setMonth(end.getMonth() + 1, 0);
  }
  if (period === 'all')
    return { start: state.tasks.map((t) => t.date).sort()[0] || anchor, end: anchor };
  return { start: dateKey(start), end: dateKey(end) };
}
/** The range of the same length right before `range`, for "compared with last week". */
export function previousRange(range: TimeRange): TimeRange {
  const start = dayDate(range.start);
  const end = dayDate(range.end);
  const days = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  const prevEnd = dayDate(range.start);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = dayDate(range.start);
  prevStart.setDate(prevStart.getDate() - days);
  return { start: dateKey(prevStart), end: dateKey(prevEnd) };
}
export function statistics(state: Snapshot, range: TimeRange, now = Date.now(), libraryId = '') {
  const tasks = state.tasks.filter(
    (t) =>
      t.date >= range.start &&
      t.date <= range.end &&
      (!libraryId || (libraryId === 'standalone' ? !t.libraryId : t.libraryId === libraryId)),
  );
  const groups = new Map<
    string,
    {
      id: string;
      name: string;
      icon: string;
      color: string;
      value: number;
      sessions: number;
      completed: number;
    }
  >();
  const days = new Map<string, number>();
  let total = 0;
  let sessionCount = 0;
  for (const task of tasks) {
    const extra = state.active?.taskId === task.id ? Math.max(0, now - state.active.since) : 0;
    // Whole seconds only: a fraction of a second would show as "0 giây" yet still take a share.
    const value = wholeSeconds(task.elapsed + extra);
    if (!value) continue;
    const id = task.libraryId || `standalone:${task.name}`;
    const group = groups.get(id) || {
      id,
      name: task.name,
      icon: task.icon,
      color: task.color,
      value: 0,
      sessions: 0,
      completed: 0,
    };
    const activeSession = state.sessions.find((s) => s.id === state.active?.sessionId);
    const count =
      task.sessionCount +
      (extra > 0 && activeSession && activeSession.endedAt === activeSession.startedAt ? 1 : 0);
    group.value += value;
    group.sessions += count;
    group.completed += task.completed ? 1 : 0;
    groups.set(id, group);
    days.set(task.date, (days.get(task.date) || 0) + value);
    total += value;
    sessionCount += count;
  }
  const bars = [];
  const d = dayDate(range.start);
  const last = dayDate(range.end);
  // Show daily bars for short ranges, monthly bars for long histories.
  if ((last.getTime() - d.getTime()) / 86400000 <= 62) {
    while (d <= last) {
      const key = dateKey(d);
      bars.push({
        date: key,
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        value: days.get(key) || 0,
      });
      d.setDate(d.getDate() + 1);
    }
  } else {
    const months = new Map<string, number>();
    for (const [date, value] of days)
      months.set(date.slice(0, 7), (months.get(date.slice(0, 7)) || 0) + value);
    for (const [key, value] of [...months].sort())
      bars.push({ date: key, label: `${key.slice(5)}/${key.slice(0, 4)}`, value });
  }
  return {
    total,
    sessionCount,
    groups: [...groups.values()].sort((a, b) => b.value - a.value),
    bars,
    completed: tasks.filter((t) => t.completed).length,
    taskCount: tasks.filter(
      (t) => t.elapsed > 0 || (state.active?.taskId === t.id && now > state.active.since),
    ).length,
  };
}
