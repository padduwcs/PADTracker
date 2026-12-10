import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  mkdtempSync,
  mkdirSync,
  rmSync,
  rmdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import initSqlJs from 'sql.js';
import { TrackerStore } from '../electron/store';
import { dateKey, defaultSettings, elapsed, type Snapshot } from '../shared/model';
import { dailyPlan } from '../shared/dailyPlan';
import { previousRange, rangeFor, statistics } from '../shared/stats';

let dir: string;
let store: TrackerStore;
let time: number;
const task = { name: 'Kiểm thử', icon: '💻', color: '#4d9993', duration: 1 };
function add() {
  store.execute({ type: 'daily.add', task });
  return store.snapshot().tasks.at(-1)!.id;
}
function advance(ms: number) {
  while (ms > 0) {
    const step = Math.min(ms, 5000);
    time += step;
    store.tick();
    ms -= step;
  }
}
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'padtracker-unit-'));
  time = new Date(2026, 11, 7, 10).getTime();
  store = await TrackerStore.open(join(dir, 'test.sqlite'), undefined, () => time);
});
afterEach(() => {
  store.close();
  rmSync(dir, { recursive: true, force: true });
});
describe('daily planning and time corrections', () => {
  it('carries independent repeating rows across midnight with fresh time and status', () => {
    time = new Date(2026, 11, 7, 23, 59, 55).getTime();
    store.tick();
    const libraryId = store.snapshot().library[0].id;
    store.execute({ type: 'daily.add', libraryId });
    const [first] = store.snapshot().tasks;
    const completed = add();
    store.execute({ type: 'daily.add', libraryId });
    store.execute({ type: 'daily.repeat', id: first.id, repeats: true });
    store.execute({ type: 'daily.repeat', id: completed, repeats: true });
    store.execute({ type: 'daily.complete', id: completed, completed: true });
    store.execute({
      type: 'time.adjust',
      id: completed,
      elapsed: 30000,
      expectedAdjustmentId: null,
    });
    store.execute({ type: 'timer.start', id: first.id });
    advance(8000);
    const state = store.snapshot();
    const carried = state.tasks.filter((t) => t.date === state.today);
    expect(carried.map((t) => t.name)).toEqual([first.name, task.name]);
    expect(carried[0].libraryId).toBe(libraryId);
    expect(carried.every((t) => t.repeats && !t.completed && !t.elapsed && !t.adjustmentId)).toBe(
      true,
    );
    expect(state.tasks.find((t) => t.id === first.id)?.elapsed).toBe(5000);
    expect(state.tasks.find((t) => t.id === completed)?.elapsed).toBe(30000);
    expect(state.active).toBeNull();
    expect(state.alarm).toBeNull();
    store.tick();
    expect(store.snapshot().tasks).toHaveLength(5);
  });

  it('restores repeating rows on the next launch and respects turning repeat off', async () => {
    const id = add();
    store.execute({ type: 'daily.repeat', id, repeats: true });
    store.execute({ type: 'daily.remove', id });
    store.close();
    time = new Date(2026, 11, 10, 12).getTime();
    store = await TrackerStore.open(join(dir, 'test.sqlite'), undefined, () => time);
    const state = store.snapshot();
    expect(state.tasks.map((t) => t.date)).toEqual(['2026-12-07', '2026-12-10']);
    const carried = state.tasks.at(-1)!;
    expect(carried).toMatchObject({ date: state.today, repeats: true, removed: false });
    store.execute({ type: 'daily.repeat', id: carried.id, repeats: false });
    store.close();
    time = new Date(2026, 11, 11, 10).getTime();
    store = await TrackerStore.open(join(dir, 'test.sqlite'), undefined, () => time);
    expect(store.snapshot().tasks).toHaveLength(2);
  });

  it('records signed corrections during a session and undoes them without losing live time', () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    advance(10000);
    const increased = store.execute({
      type: 'time.adjust',
      id,
      elapsed: 60000,
      expectedAdjustmentId: null,
    });
    const firstEdit = increased.adjustments[0];
    expect(firstEdit.delta).toBe(50000);
    expect(increased.tasks[0]).toMatchObject({ elapsed: 60000, completed: false });
    expect(increased.active?.sessionId).toBe(increased.sessions[0].id);
    expect(increased.alarm).toBeNull();
    expect(() =>
      store.execute({
        type: 'time.adjust',
        id,
        elapsed: 1000,
        expectedAdjustmentId: null,
      }),
    ).toThrow('cửa sổ khác');
    advance(5000);
    const reduced = store.execute({
      type: 'time.adjust',
      id,
      elapsed: 0,
      expectedAdjustmentId: firstEdit.id,
    });
    expect(reduced.adjustments[1].delta).toBe(-65000);
    expect(reduced.tasks[0].elapsed).toBe(0);
    expect(() => store.execute({ type: 'time.undo', id, adjustmentId: firstEdit.id })).toThrow();
    advance(3000);
    const undone = store.execute({
      type: 'time.undo',
      id,
      adjustmentId: reduced.adjustments[1].id,
    });
    expect(undone.tasks[0].elapsed).toBe(68000);
    const original = store.execute({ type: 'time.undo', id, adjustmentId: firstEdit.id });
    expect(original.tasks[0].elapsed).toBe(18000);
    expect(original.sessions[0].endedAt - original.sessions[0].startedAt).toBe(18000);
    expect(original.adjustments).toEqual([]);
  });

  it('migrates a version 1 backup with its original sessions', async () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    advance(5000);
    const sql = await initSqlJs();
    const legacy = new sql.Database(store.backup());
    legacy.run(`
      DROP INDEX idx_daily_repeat;
      DROP TABLE time_adjustments;
      ALTER TABLE daily DROP COLUMN repeatId;
      ALTER TABLE daily DROP COLUMN repeats;
      UPDATE metadata SET value='1' WHERE key='schema';
    `);
    store.restore(legacy.export());
    legacy.close();
    const state = store.snapshot();
    expect(state.tasks[0]).toMatchObject({ id, elapsed: 5000, repeats: false, adjustmentId: null });
    expect(state.adjustments).toEqual([]);
    expect(state.sessions).toHaveLength(1);
    expect(store.execute({ type: 'daily.repeat', id, repeats: true }).tasks[0].repeats).toBe(true);
  });

  it('counts flexible and excess time in the total while crediting each fixed target separately', () => {
    const addTask = (duration: number, ms: number) => {
      const id = store.execute({ type: 'daily.add', task: { ...task, duration } }).tasks.at(-1)!.id;
      store.execute({ type: 'time.adjust', id, elapsed: ms, expectedAdjustmentId: null });
      return id;
    };
    addTask(60, 90 * 60000);
    addTask(60, 0);
    addTask(0, 30 * 60000);
    const removed = addTask(60, 10 * 60000);
    store.execute({ type: 'daily.remove', id: removed });
    expect(dailyPlan(store.snapshot(), time)).toMatchObject({
      total: 130 * 60000,
      flexible: 30 * 60000,
      planned: 120 * 60000,
      credited: 60 * 60000,
      remaining: 60 * 60000,
      progress: 50,
    });
  });

  it('warns about a plan over 24 hours and the unfinished time still due before midnight', () => {
    time = new Date(2026, 11, 7, 22, 30).getTime();
    const large = store.execute({
      type: 'daily.add',
      task: { ...task, duration: 24 * 60 },
    }).tasks[0].id;
    const open = store.execute({ type: 'daily.add', task: { ...task, duration: 120 } }).tasks[1].id;
    store.execute({ type: 'daily.complete', id: large, completed: true });
    const state = store.execute({ type: 'timer.start', id: open });
    expect(dailyPlan(state, time)).toMatchObject({
      dayOverage: 120 * 60000,
      timeLeft: 90 * 60000,
      remaining: 120 * 60000,
      shortfall: 30 * 60000,
    });
    expect(state.active?.taskId).toBe(open);
  });
});
describe('actual-time timer', () => {
  it('accumulates several sessions and never includes paused time', () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    advance(30000);
    store.pause();
    advance(600000);
    store.execute({ type: 'timer.start', id });
    advance(45000);
    store.pause();
    const state = store.snapshot();
    expect(state.tasks[0].elapsed).toBe(75000);
    expect(state.tasks[0].sessionCount).toBe(2);
    expect(state.active).toBeNull();
    expect(state.currentTaskId).toBe(id);
  });
  it('switches atomically and makes starting the same task idempotent', () => {
    const a = add();
    const b = add();
    store.execute({ type: 'timer.start', id: a });
    advance(7000);
    store.execute({ type: 'timer.start', id: a });
    advance(3000);
    store.execute({ type: 'timer.start', id: b });
    advance(11000);
    store.pause();
    const state = store.snapshot();
    expect(state.tasks.find((t) => t.id === a)?.elapsed).toBe(10000);
    expect(state.tasks.find((t) => t.id === b)?.elapsed).toBe(11000);
    expect(state.sessions).toHaveLength(2);
  });
  it('counts actual milliseconds between heartbeats without double counting', () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    time += 1234;
    let state = store.snapshot();
    expect(elapsed(state.tasks[0], state, time)).toBe(1234);
    store.tick();
    state = store.snapshot();
    expect(elapsed(state.tasks[0], state, time)).toBe(1234);
    time += 766;
    store.pause();
    expect(store.snapshot().tasks[0].elapsed).toBe(2000);
  });
  it('does not complete automatically at the planned duration', () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    advance(120000);
    const state = store.snapshot();
    expect(state.active?.taskId).toBe(id);
    expect(state.tasks[0].completed).toBe(false);
    expect(state.tasks[0].elapsed).toBe(120000);
    store.execute({ type: 'daily.complete', id, completed: true });
    expect(store.snapshot().active).toBeNull();
    expect(() => store.execute({ type: 'timer.start', id })).toThrow();
  });
  it('inserts a task at the position it was dropped', () => {
    const lib = store.snapshot().library;
    store.execute({ type: 'daily.add', libraryId: lib[0].id });
    store.execute({ type: 'daily.add', libraryId: lib[1].id });
    store.execute({ type: 'daily.add', libraryId: lib[2].id, index: 1 });
    store.execute({ type: 'daily.add', task, index: 0 });
    store.execute({ type: 'daily.add', libraryId: lib[3].id, index: 99 });
    const names = store
      .snapshot()
      .tasks.sort((a, b) => a.position - b.position)
      .map((t) => t.name);
    expect(names).toEqual([task.name, lib[0].name, lib[2].name, lib[1].name, lib[3].name]);
    expect(() => store.execute({ type: 'daily.add', task, index: -1 })).toThrow();
  });
  it('loads a saved pet position from a backup with the retired corner setting', async () => {
    const sql = await initSqlJs();
    const legacy = new sql.Database(store.backup());
    legacy.run('UPDATE settings SET json=? WHERE id=1', [
      JSON.stringify({ petCorner: 'top-left', petX: 40, petY: 50, theme: 'dark' }),
    ]);
    store.restore(legacy.export());
    legacy.close();
    const s = store.snapshot().settings;
    expect(s).not.toHaveProperty('petCorner');
    expect([s.petX, s.petY, s.theme]).toEqual([40, 50, 'dark']);
    expect(s.petKind).toBe('otter');
    expect(s.language).toBe('vi');
    expect(() =>
      store.execute({ type: 'settings', settings: { language: 'xx' as never } }),
    ).toThrow();
  });
  it('ignores suspend or a long event-loop gap and remains paused on resume', () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    advance(10000);
    time += 3600000;
    store.tick();
    advance(10000);
    expect(store.snapshot().tasks[0].elapsed).toBe(10000);
    expect(store.snapshot().active).toBeNull();
  });
  it('never adds offline time after abrupt termination', async () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    // Running time reaches the disk every 30 s: a crash loses at most that, never adds time.
    advance(40000);
    const checkpoint = readFileSync(join(dir, 'test.sqlite'));
    store.close();
    // Copy the live heartbeat image rather than the gracefully closed image.
    const { writeFileSync } = await import('node:fs');
    writeFileSync(join(dir, 'test.sqlite'), checkpoint);
    time += 86400000;
    store = await TrackerStore.open(join(dir, 'test.sqlite'), undefined, () => time);
    expect(store.snapshot().active).toBeNull();
    expect(store.snapshot().tasks[0].elapsed).toBe(30000);
  });
  it('writes running time at most every 30 seconds, and at once on any command', () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    const file = join(dir, 'test.sqlite');
    const before = readFileSync(file);
    advance(25000);
    expect(readFileSync(file).equals(before)).toBe(true);
    store.pause();
    expect(readFileSync(file).equals(before)).toBe(false);
    expect(store.snapshot().tasks[0].elapsed).toBe(25000);
  });
  it('keeps one copy of the data per day, the last seven', () => {
    for (let day = 0; day < 10; day++) {
      add();
      time += 86400000;
    }
    add();
    const backups = readdirSync(join(dir, 'backups')).sort();
    expect(backups).toHaveLength(7);
    expect(backups.at(-1)).toBe(`padtracker-${dateKey(time)}.sqlite`);
  });
  it('refuses data written by a newer version and keeps the file untouched', async () => {
    const initSqlJs = (await import('sql.js')).default;
    const SQL = await initSqlJs();
    const file = join(dir, 'test.sqlite');
    store.close();
    const db = new SQL.Database(readFileSync(file));
    db.run("UPDATE metadata SET value='99' WHERE key='schema'");
    const { writeFileSync } = await import('node:fs');
    const newer = db.export();
    writeFileSync(file, newer);
    await expect(TrackerStore.open(file, undefined, () => time)).rejects.toThrow(/mới hơn/);
    expect(readFileSync(file).equals(Buffer.from(newer))).toBe(true);
    store = await TrackerStore.open(join(dir, 'other.sqlite'), undefined, () => time);
  });
  it('pauses safely after a backward system-clock change', () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    advance(10000);
    time -= 60000;
    store.tick();
    expect(store.snapshot().active).toBeNull();
    expect(store.snapshot().tasks[0].elapsed).toBe(10000);
  });
  it('closes the old session at midnight and leaves the new plan empty', () => {
    time = new Date(2026, 11, 7, 23, 59, 55).getTime();
    store.tick();
    const id = add();
    const libraryId = store.snapshot().library[0].id;
    store.execute({ type: 'daily.add', libraryId });
    store.execute({ type: 'timer.start', id });
    time += 8000;
    store.tick();
    const state = store.snapshot();
    expect(state.tasks).toHaveLength(2);
    expect(state.today).toBe('2026-12-08');
    expect(state.tasks.every((t) => t.date === '2026-12-07')).toBe(true);
    expect(state.tasks.find((t) => t.id === id)?.elapsed).toBe(5000);
    expect(state.active).toBeNull();
    expect(state.currentTaskId).toBeNull();
    expect(state.sessions[0].endedAt).toBe(new Date(2026, 11, 8).getTime());
    expect(store.execute({ type: 'daily.add', libraryId }).tasks.at(-1)).toMatchObject({
      date: state.today,
      elapsed: 0,
      completed: false,
    });
  });
  it('alarms once on accumulated planned time and keeps recording until paused', async () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    advance(30000);
    store.pause();
    store.execute({ type: 'timer.start', id });
    advance(29999);
    expect(store.snapshot().alarm).toBeNull();
    advance(1);
    expect(store.snapshot().alarm).toEqual({ taskId: id, name: task.name, kind: 'target' });
    expect(store.execute({ type: 'alarm.dismiss', taskId: 'other' }).alarm?.taskId).toBe(id);
    const dismissed = store.execute({ type: 'alarm.dismiss', taskId: id });
    expect(dismissed.alarm).toBeNull();
    expect(dismissed.active?.taskId).toBe(id);
    advance(5000);
    expect(store.snapshot().tasks[0].elapsed).toBe(65000);
    expect(store.snapshot().tasks[0].completed).toBe(false);

    store.close();
    store = await TrackerStore.open(join(dir, 'test.sqlite'), undefined, () => time);
    const completed = store.execute({ type: 'daily.complete', id, completed: true });
    expect(completed.alarm).toBeNull();
    expect(completed.tasks[0].completed).toBe(true);
  });
  it('alarms for manual completion on a flexible task and clears the notice at midnight', () => {
    time = new Date(2026, 11, 7, 23, 59, 53).getTime();
    store.tick();
    const id = store.execute({ type: 'daily.add', task: { ...task, duration: 0 } }).tasks[0].id;
    store.execute({ type: 'timer.start', id });
    advance(4000);
    expect(store.snapshot().alarm).toBeNull();
    const completed = store.execute({ type: 'daily.complete', id, completed: true });
    expect(completed.alarm).toMatchObject({ taskId: id, kind: 'completed' });
    expect(completed.active).toBeNull();
    advance(3000);
    expect(store.snapshot().alarm).toBeNull();
    expect(store.snapshot().tasks[0].completed).toBe(true);
  });
});
describe('storage and tasks', () => {
  it('keeps daily snapshots and history when a library task is edited or deleted', () => {
    const lib = store.snapshot().library[0];
    store.execute({ type: 'daily.add', libraryId: lib.id });
    const id = store.snapshot().tasks[0].id;
    store.execute({ type: 'timer.start', id });
    advance(10000);
    store.pause();
    store.execute({ type: 'library.save', id: lib.id, task: { ...task, name: 'Đổi tên' } });
    store.execute({ type: 'library.delete', id: lib.id });
    store.execute({ type: 'daily.remove', id });
    const state = store.snapshot();
    expect(state.tasks[0].name).toBe(lib.name);
    expect(state.tasks[0].elapsed).toBe(10000);
    expect(state.tasks[0].removed).toBe(true);
    expect(statistics(state, { start: state.today, end: state.today }, time).total).toBe(10000);
  });
  it('supports a standalone daily task, reordering and different planned durations', () => {
    const a = add();
    const b = add();
    store.execute({ type: 'daily.reorder', ids: [b, a] });
    store.execute({ type: 'daily.edit', id: b, task: { ...task, duration: 120 } });
    const state = store.snapshot();
    expect(state.tasks[0].id).toBe(b);
    expect(state.tasks[0].duration).toBe(120);
    expect(state.tasks[0].libraryId).toBeNull();
    expect(state.library).toHaveLength(8);
  });
  it('adds a library task several times as independent parts and validates input', () => {
    const id = store.snapshot().library[0].id;
    store.execute({ type: 'daily.add', libraryId: id });
    store.execute({ type: 'daily.add', libraryId: id });
    const [first, second] = store.snapshot().tasks;
    store.execute({ type: 'timer.start', id: second.id });
    advance(7000);
    store.pause();
    let state = store.snapshot();
    expect(state.tasks.find((t) => t.id === first.id)?.elapsed).toBe(0);
    expect(state.tasks.find((t) => t.id === second.id)?.elapsed).toBe(7000);
    store.execute({ type: 'daily.remove', id: first.id });
    state = store.snapshot();
    expect(state.tasks.filter((t) => !t.removed).map((t) => t.id)).toEqual([second.id]);
    expect(statistics(state, { start: state.today, end: state.today }, time).groups).toHaveLength(
      1,
    );
    expect(() => store.execute({ type: 'daily.add', task: { ...task, duration: -1 } })).toThrow();
    expect(() => store.execute({ type: 'daily.add', task: { ...task, name: ' ' } })).toThrow();
    expect(store.snapshot().tasks).toHaveLength(2);
  });
  it('keeps the pet size within limits', () => {
    store.execute({ type: 'settings', settings: { petScale: 1.3 } });
    expect(store.snapshot().settings.petScale).toBe(1.3);
    expect(() => store.execute({ type: 'settings', settings: { petScale: 3 } })).toThrow();
    expect(() =>
      store.execute({ type: 'settings', settings: { petScale: 'big' as never } }),
    ).toThrow();
  });
  it('persists settings and real sessions through a restart', async () => {
    const id = add();
    store.execute({
      type: 'settings',
      settings: { theme: 'dark', petVisible: false, petX: 25, petKind: 'shiba' },
    });
    expect(() =>
      store.execute({ type: 'settings', settings: { petKind: 'unknown' as never } }),
    ).toThrow();
    store.execute({ type: 'timer.start', id });
    advance(6500);
    store.close();
    store = await TrackerStore.open(join(dir, 'test.sqlite'), undefined, () => time);
    expect(store.snapshot().settings.theme).toBe('dark');
    expect(store.snapshot().settings.petVisible).toBe(false);
    expect(store.snapshot().settings.petX).toBe(25);
    expect(store.snapshot().settings.petKind).toBe('shiba');
    expect(store.snapshot().tasks[0].elapsed).toBe(6500);
    expect(store.snapshot().active).toBeNull();
  });
  it('restores a SQLite backup and retains a separate pre-restore copy', () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    advance(7500);
    const backup = store.backup();
    add();
    store.restore(backup);
    expect(store.snapshot().tasks).toHaveLength(1);
    expect(store.snapshot().tasks[0].elapsed).toBe(7500);
    expect(readdirSync(dir).some((f) => f.includes('before-restore'))).toBe(true);
    expect(store.snapshot().active).toBeNull();
  });
  it('rejects a corrupt backup without changing existing data', () => {
    add();
    expect(() => store.restore(new Uint8Array([1, 2, 3]))).toThrow();
    expect(store.snapshot().tasks).toHaveLength(1);
  });
  it('clears work, settings and managed backups without re-seeding the library', async () => {
    const id = add();
    store.execute({ type: 'settings', settings: { theme: 'dark', petScale: 1.2 } });
    store.restore(store.backup());
    store.execute({ type: 'timer.start', id });
    advance(5000);
    const manual = join(dir, 'my-backup.sqlite');
    writeFileSync(manual, readFileSync(store.path));
    expect(readdirSync(store.backupDir)).toHaveLength(1);
    expect(readdirSync(dir).some((name) => name.includes('before-restore'))).toBe(true);

    expect(store.clearData()).toBe(true);
    const empty = {
      library: [],
      tasks: [],
      sessions: [],
      active: null,
      currentTaskId: null,
      alarm: null,
      settings: defaultSettings,
    };
    expect(store.snapshot()).toMatchObject(empty);
    expect(readdirSync(store.backupDir)).toEqual([]);
    expect(readdirSync(dir).some((name) => name.includes('before-restore'))).toBe(false);
    expect(readFileSync(manual).length).toBeGreaterThan(0);
    store.close();
    store = await TrackerStore.open(join(dir, 'test.sqlite'), undefined, () => time);
    expect(store.snapshot()).toMatchObject(empty);
  });
  it('keeps live data and its backups if writing the blank database fails', () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    const original = readFileSync(store.path);
    const copies = readdirSync(store.backupDir);
    const temp = `${store.path}.tmp`;
    mkdirSync(temp);
    try {
      expect(() => store.clearData()).toThrow();
      expect(store.snapshot().active?.taskId).toBe(id);
      expect(readFileSync(store.path)).toEqual(original);
      expect(readdirSync(store.backupDir)).toEqual(copies);
    } finally {
      rmdirSync(temp);
    }
  });
});
describe('statistics', () => {
  it('calculates totals, session counts, task filters and empty ranges from actual sessions', () => {
    const lib = store.snapshot().library[0];
    store.execute({ type: 'daily.add', libraryId: lib.id });
    const a = store.snapshot().tasks[0].id;
    const b = add();
    store.execute({ type: 'timer.start', id: a });
    advance(30000);
    store.execute({ type: 'timer.start', id: b });
    advance(10000);
    store.pause();
    const state = store.snapshot();
    const range = { start: state.today, end: state.today };
    const stats = statistics(state, range, time);
    expect(stats.total).toBe(40000);
    expect(stats.sessionCount).toBe(2);
    expect(stats.groups.map((g) => g.value)).toEqual([30000, 10000]);
    expect(stats.bars[0].value).toBe(40000);
    expect(statistics(state, range, time, lib.id).total).toBe(30000);
    expect(statistics(state, { start: '2026-12-01', end: '2026-12-06' }, time).total).toBe(0);
  });
  it('leaves sub-second time out of totals and shares, and finds the previous range', () => {
    const a = add();
    const b = add();
    store.execute({ type: 'timer.start', id: a });
    advance(5000);
    store.execute({ type: 'timer.start', id: b });
    time += 400;
    store.pause();
    const state = store.snapshot();
    const stats = statistics(state, { start: state.today, end: state.today }, time);
    expect(stats.total).toBe(5000);
    expect(stats.groups).toHaveLength(1);
    expect(previousRange({ start: '2026-12-07', end: '2026-12-13' })).toEqual({
      start: '2026-11-30',
      end: '2026-12-06',
    });
    expect(previousRange({ start: '2026-12-01', end: '2026-12-01' })).toEqual({
      start: '2026-11-30',
      end: '2026-11-30',
    });
  });
  it('uses Monday-based weeks and calendar months', () => {
    const state = store.snapshot();
    expect(rangeFor('week', '2026-12-09', state)).toEqual({
      start: '2026-12-07',
      end: '2026-12-13',
    });
    expect(rangeFor('month', '2026-12-09', state)).toEqual({
      start: '2026-12-01',
      end: '2026-12-31',
    });
    expect(dateKey(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01');
  });
  it('counts a just-started active session only once', () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    time += 2000;
    let state = store.snapshot();
    expect(statistics(state, { start: state.today, end: state.today }, time).sessionCount).toBe(1);
    store.tick();
    time += 1000;
    state = store.snapshot();
    expect(statistics(state, { start: state.today, end: state.today }, time).sessionCount).toBe(1);
  });
  it('counts a resumed session even if it starts at the exact previous end timestamp', () => {
    const id = add();
    store.execute({ type: 'timer.start', id });
    advance(5000);
    store.pause();
    store.execute({ type: 'timer.start', id });
    time += 1000;
    const state = store.snapshot();
    expect(statistics(state, { start: state.today, end: state.today }, time).sessionCount).toBe(2);
  });
});
