import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  copyFileSync,
  readdirSync,
  unlinkSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  defaultSettings,
  PET_SCALE_MIN,
  PET_SCALE_MAX,
  dateKey,
  endOfDay,
  isPetKind,
  type Command,
  type DailyTask,
  type LibraryTask,
  type Session,
  type Settings,
  type Snapshot,
  type TimeAdjustment,
  type TaskInput,
} from '../shared/model';

/** Current data format. Bump it and add a step to `migrations` when the tables change. */
export const SCHEMA = 2;
/**
 * `migrations[n]` upgrades a database from version n-1 to n, inside one transaction. A data
 * file (or a backup being restored) from an older version is brought up to SCHEMA on open.
 */
const migrations: Record<number, (db: Database) => void> = {
  2(db) {
    db.run(`
      ALTER TABLE daily ADD COLUMN repeatId TEXT;
      ALTER TABLE daily ADD COLUMN repeats INTEGER NOT NULL DEFAULT 0;
      CREATE UNIQUE INDEX idx_daily_repeat ON daily(repeatId,date) WHERE repeatId IS NOT NULL;
      CREATE TABLE time_adjustments (
        id TEXT PRIMARY KEY, taskId TEXT NOT NULL REFERENCES daily(id),
        createdAt INTEGER NOT NULL, delta INTEGER NOT NULL CHECK(delta <> 0)
      );
      CREATE INDEX idx_adjustments_task ON time_adjustments(taskId);
    `);
  },
};
function migrate(db: Database, from: number) {
  for (let v = from + 1; v <= SCHEMA; v++) {
    const step = migrations[v];
    if (!step) throw new Error(`Thiếu bước nâng cấp dữ liệu lên phiên bản ${v}.`);
    db.run('BEGIN');
    try {
      step(db);
      db.run("UPDATE metadata SET value=? WHERE key='schema'", [String(v)]);
      db.run('COMMIT');
    } catch (e) {
      db.run('ROLLBACK');
      throw e;
    }
  }
}
function schemaOf(db: Database): number | null {
  const value = db.exec("SELECT value FROM metadata WHERE key='schema'")[0]?.values[0]?.[0];
  return value === undefined ? null : Number(value);
}
/** While the timer runs, its time is written to disk at most this often (ms). */
const TICK_SAVE_INTERVAL = 30000;
/** Daily copies of the data file kept in the `backups` folder next to it. */
const DAILY_BACKUPS = 7;
const DAILY_COPY = /^padtracker-\d{4}-\d{2}-\d{2}\.sqlite$/;

function ensureTables(db: Database) {
  db.run(`PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS library (id TEXT PRIMARY KEY, name TEXT NOT NULL, icon TEXT NOT NULL, color TEXT NOT NULL, duration INTEGER NOT NULL, archived INTEGER NOT NULL DEFAULT 0, createdAt INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS daily (id TEXT PRIMARY KEY, libraryId TEXT, date TEXT NOT NULL, name TEXT NOT NULL, icon TEXT NOT NULL, color TEXT NOT NULL, duration INTEGER NOT NULL, position INTEGER NOT NULL, completed INTEGER NOT NULL DEFAULT 0, removed INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, taskId TEXT NOT NULL REFERENCES daily(id), startedAt INTEGER NOT NULL, endedAt INTEGER NOT NULL CHECK(endedAt >= startedAt));
    CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_daily_date ON daily(date);
    CREATE INDEX IF NOT EXISTS idx_sessions_task ON sessions(taskId);`);
}

function initializeSettings(db: Database) {
  db.run("INSERT INTO metadata VALUES ('schema','1')");
  db.run('INSERT INTO settings VALUES (1,?)', [JSON.stringify(defaultSettings)]);
  migrate(db, 1);
}

const examples: TaskInput[] = [
  { name: 'Lập trình', icon: '💻', color: '#4d9993', duration: 120 },
  { name: 'Học tiếng Anh', icon: '📖', color: '#ee946c', duration: 60 },
  { name: 'Đọc sách', icon: '📙', color: '#eab779', duration: 60 },
  { name: 'Tập thể dục', icon: '🏋️', color: '#7da8ae', duration: 30 },
  { name: 'Thiền', icon: '🪷', color: '#da969a', duration: 15 },
  { name: 'Vẽ', icon: '🎨', color: '#d3a170', duration: 60 },
  { name: 'Nghe nhạc', icon: '🎵', color: '#9297c9', duration: 30 },
  { name: 'Nghỉ ngơi', icon: '☕', color: '#b69a87', duration: 15 },
];
function input(task: TaskInput): TaskInput {
  if (!task || typeof task.name !== 'string' || !task.name.trim() || task.name.length > 100)
    throw new Error('Tên công việc cần có từ 1 đến 100 ký tự.');
  if (typeof task.icon !== 'string' || !task.icon || task.icon.length > 20)
    throw new Error('Biểu tượng không hợp lệ.');
  if (!/^#[0-9a-f]{6}$/i.test(task.color)) throw new Error('Màu không hợp lệ.');
  if (!Number.isInteger(task.duration) || task.duration < 0 || task.duration > 10080)
    throw new Error('Thời lượng phải từ 0 đến 10.080 phút.');
  return { ...task, name: task.name.trim() };
}

export class TrackerStore {
  private db: Database;
  private active: { taskId: string; sessionId: string; since: number } | null = null;
  private alarm: Snapshot['alarm'] = null;
  private lastTick: number;
  private lastDay: string;
  private lastSaved = 0;
  private dirty = false;
  private sql: SqlJsStatic;
  private constructor(
    sql: SqlJsStatic,
    public readonly path: string,
    private now: () => number,
  ) {
    this.sql = sql;
    this.db = existsSync(path) ? new sql.Database(readFileSync(path)) : new sql.Database();
    this.lastTick = now();
    this.lastDay = dateKey(now());
    ensureTables(this.db);
    const version = schemaOf(this.db);
    if (version !== null && !(version >= 1 && version <= SCHEMA))
      throw new Error(
        'Dữ liệu được tạo bởi phiên bản PADTracker mới hơn. Hãy cập nhật ứng dụng để mở.',
      );
    if (version !== null) migrate(this.db, version);
    else {
      initializeSettings(this.db);
      for (const task of examples) this.saveLibrary(task);
    }
    this.transaction(() => this.rollDaily(this.lastDay), false);
    this.persist();
  }
  static async open(path: string, wasmPath?: string, now = Date.now): Promise<TrackerStore> {
    const sql = await initSqlJs(wasmPath ? { locateFile: () => wasmPath } : undefined);
    return new TrackerStore(sql, path, now);
  }
  private rows(query: string, args: (string | number | null)[] = []): Record<string, any>[] {
    const statement = this.db.prepare(query);
    try {
      statement.bind(args);
      const rows = [];
      while (statement.step()) rows.push(statement.getAsObject());
      return rows;
    } finally {
      statement.free();
    }
  }
  /** Folder of the daily copies (one per day the app was used, the last DAILY_BACKUPS kept). */
  get backupDir() {
    return join(dirname(this.path), 'backups');
  }
  /**
   * Writes the whole database to a temporary file, flushed, then renames it over the data
   * file, so a crash never leaves a half-written file. Before the first write of a day the
   * previous file is copied to backups/padtracker-YYYY-MM-DD.sqlite.
   */
  private persist(keepDailyBackup = true) {
    mkdirSync(dirname(this.path), { recursive: true });
    const bytes = this.db.export();
    const temp = this.path + '.tmp';
    writeFileSync(temp, bytes, { flush: true });
    if (keepDailyBackup && existsSync(this.path)) this.dailyBackup();
    renameSync(temp, this.path);
    this.lastSaved = this.now();
    this.dirty = false;
  }
  private dailyBackup() {
    try {
      const target = join(this.backupDir, `padtracker-${dateKey(this.now())}.sqlite`);
      if (existsSync(target)) return;
      mkdirSync(this.backupDir, { recursive: true });
      copyFileSync(this.path, target);
      const old = readdirSync(this.backupDir)
        .filter((f) => DAILY_COPY.test(f))
        .sort()
        .slice(0, -DAILY_BACKUPS);
      for (const f of old) unlinkSync(join(this.backupDir, f));
    } catch {
      // A backup that cannot be written must never stop the data itself from being saved.
    }
  }
  /** Writes pending timer time, if any (e.g. before quitting). */
  flush() {
    if (this.dirty) this.persist();
  }
  private transaction(fn: () => void, save = true) {
    this.db.run('BEGIN IMMEDIATE');
    const previous = this.active ? { ...this.active } : null;
    const previousAlarm = this.alarm;
    try {
      fn();
      this.db.run('COMMIT');
    } catch (err) {
      this.db.run('ROLLBACK');
      this.active = previous;
      this.alarm = previousAlarm;
      throw err;
    }
    this.dirty = true;
    if (save) this.persist();
  }
  private saveLibrary(task: TaskInput, id: string = randomUUID()): string {
    const t = input(task);
    this.db.run(
      `INSERT INTO library (id,name,icon,color,duration,createdAt) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,icon=excluded.icon,color=excluded.color,duration=excluded.duration`,
      [id, t.name, t.icon, t.color, t.duration, this.now()],
    );
    return id;
  }
  private task(id: string): DailyTask {
    const t = this.rows('SELECT * FROM daily WHERE id=?', [id])[0];
    if (!t || t.removed) throw new Error('Không tìm thấy công việc.');
    return t as DailyTask;
  }
  private addDaily(task: TaskInput, libraryId: string | null, date: string): string {
    const t = input(task);
    const id = randomUUID();
    const position = Number(
      this.rows('SELECT COALESCE(MAX(position),-1)+1 AS position FROM daily WHERE date=?', [
        date,
      ])[0].position,
    );
    this.db.run(
      'INSERT INTO daily (id,libraryId,date,name,icon,color,duration,position) VALUES (?,?,?,?,?,?,?,?)',
      [id, libraryId, date, t.name, t.icon, t.color, t.duration, position],
    );
    return id;
  }
  /** Copy the latest occurrence of each enabled series directly to the day being opened. */
  private rollDaily(date: string) {
    const sources = this.rows(
      `SELECT d.* FROM daily d
       WHERE d.date < ? AND d.repeats=1 AND d.repeatId IS NOT NULL
         AND NOT EXISTS (
           SELECT 1 FROM daily newer
           WHERE newer.repeatId=d.repeatId AND newer.date>d.date AND newer.date<=?
         )
       ORDER BY d.position,d.id`,
      [date, date],
    );
    for (const source of sources) {
      const id = this.addDaily(source as TaskInput, source.libraryId, date);
      this.db.run('UPDATE daily SET repeatId=?, repeats=1 WHERE id=?', [source.repeatId, id]);
    }
  }
  private todayTask(id: string, at: number) {
    const task = this.task(id);
    if (task.date !== dateKey(at)) throw new Error('Chỉ chỉnh được công việc của hôm nay.');
    return task;
  }
  private latestAdjustment(taskId: string): TimeAdjustment | undefined {
    return this.rows('SELECT * FROM time_adjustments WHERE taskId=? ORDER BY rowid DESC LIMIT 1', [
      taskId,
    ])[0] as TimeAdjustment | undefined;
  }
  private spent(taskId: string): number {
    return this.rows(
      `SELECT COALESCE((SELECT SUM(endedAt-startedAt) FROM sessions WHERE taskId=?),0)
            + COALESCE((SELECT SUM(delta) FROM time_adjustments WHERE taskId=?),0) AS elapsed`,
      [taskId, taskId],
    )[0].elapsed;
  }
  /** Moves a just-added task from the end of its day's list to `index`. */
  private insertDaily(id: string, index?: number) {
    if (index === undefined) return;
    if (!Number.isInteger(index) || index < 0) throw new Error('Vị trí không hợp lệ.');
    const date = this.task(id).date;
    const ids = this.rows(
      'SELECT id FROM daily WHERE date=? AND removed=0 AND id<>? ORDER BY position, rowid',
      [date, id],
    ).map((r) => String(r.id));
    ids.splice(Math.min(index, ids.length), 0, id);
    ids.forEach((taskId, pos) =>
      this.db.run('UPDATE daily SET position=? WHERE id=?', [pos, taskId]),
    );
  }
  private begin(id: string, at: number) {
    const sessionId = randomUUID();
    this.db.run('INSERT INTO sessions VALUES (?,?,?,?)', [sessionId, id, at, at]);
    this.active = { taskId: id, sessionId, since: at };
    this.db.run(
      "INSERT INTO metadata (key,value) VALUES ('focus',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
      [id],
    );
  }
  private raiseAlarm(task: DailyTask, kind: NonNullable<Snapshot['alarm']>['kind']) {
    // Remember which daily task already rang so resuming or restarting cannot ring it again.
    this.db.run("INSERT OR IGNORE INTO metadata (key,value) VALUES (?, '1')", [`alarm:${task.id}`]);
    if (this.db.getRowsModified()) this.alarm = { taskId: task.id, name: task.name, kind };
  }
  /** Record to midnight at most. The next day starts with its own plan. */
  private account(at: number) {
    const active = this.active;
    if (!active) return;
    const task = this.task(active.taskId);
    const today = dateKey(at);
    if (task.date !== today) {
      if (today > task.date && dateKey(active.since) === task.date) {
        const end = Math.min(at, endOfDay(active.since));
        if (end > active.since)
          this.db.run('UPDATE sessions SET endedAt=? WHERE id=?', [end, active.sessionId]);
      }
      this.active = null;
      return;
    }
    if (at <= active.since) return;

    if (task.duration > 0) {
      const target = task.duration * 60000;
      const elapsed = this.spent(task.id);
      if (elapsed < target && elapsed + at - active.since >= target)
        this.raiseAlarm(task, 'target');
    }
    this.db.run('UPDATE sessions SET endedAt=? WHERE id=?', [at, active.sessionId]);
    active.since = at;
  }
  private syncClock(at: number): boolean {
    const gap = at - this.lastTick;
    this.lastTick = at;
    const day = dateKey(at);
    const dayChanged = this.lastDay !== day;
    if (!this.active && !dayChanged) {
      if (!this.dirty) return false;
      this.persist();
      return true;
    }
    // Running time is kept in memory every tick and written every TICK_SAVE_INTERVAL; any
    // command, pause, suspend or quit writes it at once.
    const previousAlarm = this.alarm;
    this.transaction(() => {
      if (dayChanged) {
        this.rollDaily(day);
        this.alarm = null;
      }
      // A missed heartbeat means suspend, a clock jump or a blocked process: never count the gap.
      if (gap > 20000 || gap < 0) this.active = null;
      else this.account(at);
    }, false);
    this.lastDay = day;
    const changed = dayChanged || !this.active || previousAlarm !== this.alarm;
    const checkpoint = changed || at - this.lastSaved >= TICK_SAVE_INTERVAL || at < this.lastSaved;
    if (checkpoint) this.persist();
    return checkpoint;
  }
  tick(): boolean {
    return this.syncClock(this.now());
  }
  pause() {
    this.syncClock(this.now());
    this.active = null;
    this.flush();
  }
  execute(command: Command): Snapshot {
    const at = this.now();
    this.syncClock(at);
    if (command.type === 'alarm.dismiss') {
      if (this.alarm?.taskId === command.taskId) this.alarm = null;
      return this.snapshot();
    }
    this.transaction(() => {
      switch (command.type) {
        case 'library.save':
          this.saveLibrary(command.task, command.id);
          break;
        case 'library.archive':
          this.db.run('UPDATE library SET archived=? WHERE id=?', [
            command.archived ? 1 : 0,
            command.id,
          ]);
          break;
        case 'library.delete':
          this.db.run('DELETE FROM library WHERE id=?', [command.id]);
          break;
        case 'daily.add': {
          const date = dateKey(at);
          if (command.libraryId) {
            const lib = this.rows('SELECT * FROM library WHERE id=? AND archived=0', [
              command.libraryId,
            ])[0];
            if (!lib) throw new Error('Công việc không còn trong kho.');
            // The same task may be added again: each copy is an independent part with its own time.
            this.insertDaily(
              this.addDaily(lib as TaskInput, command.libraryId, date),
              command.index,
            );
          } else if (command.task)
            this.insertDaily(this.addDaily(command.task, null, date), command.index);
          else throw new Error('Thiếu thông tin công việc.');
          break;
        }
        case 'daily.edit': {
          this.task(command.id);
          const t = input(command.task);
          this.db.run('UPDATE daily SET name=?,icon=?,color=?,duration=? WHERE id=?', [
            t.name,
            t.icon,
            t.color,
            t.duration,
            command.id,
          ]);
          break;
        }
        case 'daily.remove':
          this.task(command.id);
          if (this.active?.taskId === command.id) this.active = null;
          this.db.run('UPDATE daily SET removed=1 WHERE id=?', [command.id]);
          break;
        case 'daily.repeat':
          this.todayTask(command.id, at);
          if (typeof command.repeats !== 'boolean') throw new Error('Tùy chọn lặp không hợp lệ.');
          this.db.run('UPDATE daily SET repeatId=COALESCE(repeatId,id), repeats=? WHERE id=?', [
            command.repeats ? 1 : 0,
            command.id,
          ]);
          break;
        case 'daily.complete': {
          const task = this.task(command.id);
          if (command.completed && this.active?.taskId === command.id) this.active = null;
          this.db.run('UPDATE daily SET completed=? WHERE id=?', [
            command.completed ? 1 : 0,
            command.id,
          ]);
          if (command.completed && !task.completed && task.date === dateKey(at))
            this.raiseAlarm(task, 'completed');
          break;
        }
        case 'daily.reorder': {
          if (!Array.isArray(command.ids) || new Set(command.ids).size !== command.ids.length)
            throw new Error('Thứ tự không hợp lệ.');
          command.ids.forEach((id, pos) => {
            if (this.task(id).date !== dateKey(at))
              throw new Error('Chỉ sắp xếp công việc hôm nay.');
            this.db.run('UPDATE daily SET position=? WHERE id=?', [pos, id]);
          });
          break;
        }
        case 'timer.start': {
          const t = this.task(command.id);
          if (t.date !== dateKey(at) || t.completed)
            throw new Error('Hãy chọn công việc chưa hoàn thành của hôm nay.');
          if (this.active?.taskId !== command.id) this.begin(command.id, at);
          break;
        }
        case 'timer.pause':
          this.active = null;
          break;
        case 'time.adjust': {
          const task = this.todayTask(command.id, at);
          if (!Number.isSafeInteger(command.elapsed) || command.elapsed < 0)
            throw new Error('Thời gian đã làm không hợp lệ.');
          if ((this.latestAdjustment(task.id)?.id ?? null) !== command.expectedAdjustmentId)
            throw new Error('Thời gian vừa được chỉnh ở cửa sổ khác. Hãy thử lại.');
          const delta = command.elapsed - this.spent(task.id);
          if (delta) {
            this.db.run(
              'INSERT INTO time_adjustments (id,taskId,createdAt,delta) VALUES (?,?,?,?)',
              [randomUUID(), task.id, at, delta],
            );
          }
          break;
        }
        case 'time.undo': {
          const task = this.todayTask(command.id, at);
          const previous = this.latestAdjustment(task.id);
          if (!previous || previous.id !== command.adjustmentId)
            throw new Error('Lần điều chỉnh này đã thay đổi. Hãy kiểm tra lại thời gian.');
          this.db.run('DELETE FROM time_adjustments WHERE id=?', [previous.id]);
          break;
        }
        case 'settings': {
          const current = this.settings();
          const s = command.settings;
          for (const key of ['autoStart', 'petVisible', 'alwaysOnTop', 'alarmSound'] as const)
            if (s[key] !== undefined && typeof s[key] !== 'boolean')
              throw new Error('Cài đặt không hợp lệ.');
          if (s.theme !== undefined && !['light', 'dark'].includes(s.theme))
            throw new Error('Giao diện không hợp lệ.');
          if (s.language !== undefined && s.language !== 'vi')
            throw new Error('Ngôn ngữ không hợp lệ.');
          if (s.petKind !== undefined && !isPetKind(s.petKind))
            throw new Error('Pet không hợp lệ.');
          if (
            s.petScale !== undefined &&
            (typeof s.petScale !== 'number' ||
              !(s.petScale >= PET_SCALE_MIN - 1e-9 && s.petScale <= PET_SCALE_MAX + 1e-9))
          )
            throw new Error('Kích thước pet không hợp lệ.');
          for (const key of ['petX', 'petY'] as const)
            if (
              s[key] !== undefined &&
              s[key] !== null &&
              (!Number.isFinite(s[key]) || Math.abs(s[key]!) > 100000)
            )
              throw new Error('Vị trí không hợp lệ.');
          const next: Settings = { ...current };
          for (const key of Object.keys(current) as (keyof Settings)[])
            if (s[key] !== undefined) (next as any)[key] = s[key];
          this.db.run('UPDATE settings SET json=? WHERE id=1', [JSON.stringify(next)]);
          break;
        }
        default:
          throw new Error('Thao tác không được hỗ trợ.');
      }
    });
    return this.snapshot();
  }
  settings(): Settings {
    const { petCorner: _oldCorner, ...saved } = JSON.parse(
      this.rows('SELECT json FROM settings WHERE id=1')[0].json,
    );
    return {
      ...defaultSettings,
      ...saved,
      petKind: isPetKind(saved.petKind) ? saved.petKind : defaultSettings.petKind,
    };
  }
  snapshot(): Snapshot {
    const today = this.lastDay;
    return {
      library: this.rows('SELECT * FROM library ORDER BY createdAt,rowid').map((t) => ({
        ...t,
        archived: !!t.archived,
      })) as LibraryTask[],
      tasks: this.rows(
        `SELECT d.id,d.libraryId,d.date,d.name,d.icon,d.color,d.duration,d.position,
                d.repeats,d.completed,d.removed,
                COALESCE(SUM(s.endedAt-s.startedAt),0)
                  + COALESCE((SELECT SUM(delta) FROM time_adjustments WHERE taskId=d.id),0) AS elapsed,
                COUNT(CASE WHEN s.endedAt>s.startedAt THEN 1 END) AS sessionCount,
                (SELECT id FROM time_adjustments WHERE taskId=d.id ORDER BY rowid DESC LIMIT 1) AS adjustmentId
         FROM daily d LEFT JOIN sessions s ON s.taskId=d.id GROUP BY d.id ORDER BY d.date,d.position`,
      ).map((t) => ({
        ...t,
        repeats: !!t.repeats,
        completed: !!t.completed,
        removed: !!t.removed,
      })) as DailyTask[],
      sessions: this.rows('SELECT * FROM sessions ORDER BY startedAt') as Session[],
      adjustments: this.rows('SELECT * FROM time_adjustments ORDER BY rowid') as TimeAdjustment[],
      settings: this.settings(),
      active: this.active ? { ...this.active } : null,
      currentTaskId:
        this.rows(
          "SELECT d.id FROM metadata m JOIN daily d ON d.id=m.value WHERE m.key='focus' AND d.date=? AND d.removed=0 AND d.completed=0",
          [today],
        )[0]?.id || null,
      alarm: this.alarm,
      today,
      dataPath: this.path,
    };
  }
  backup(): Uint8Array {
    this.pause();
    return this.db.export();
  }
  /** Replaces the live database without writing a recovery copy of the deleted data. */
  clearData(): boolean {
    const blank = new this.sql.Database();
    const previous = this.db;
    try {
      ensureTables(blank);
      initializeSettings(blank);
      this.db = blank;
      this.persist(false);
    } catch (e) {
      this.db = previous;
      blank.close();
      throw e;
    }
    this.active = null;
    this.alarm = null;
    this.lastTick = this.now();
    this.lastDay = dateKey(this.lastTick);
    previous.close();

    const prefix = `${basename(this.path)}.before-restore-`;
    const dailyDeleted = this.deleteCopies(this.backupDir, (name) => DAILY_COPY.test(name));
    const restoreDeleted = this.deleteCopies(
      dirname(this.path),
      (name) => name.startsWith(prefix) && /^\d+\.sqlite$/.test(name.slice(prefix.length)),
    );
    return dailyDeleted && restoreDeleted;
  }
  private deleteCopies(directory: string, matches: (name: string) => boolean): boolean {
    try {
      let allDeleted = true;
      for (const entry of readdirSync(directory, { withFileTypes: true })) {
        if (!entry.isFile() || !matches(entry.name)) continue;
        try {
          unlinkSync(join(directory, entry.name));
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') allDeleted = false;
        }
      }
      return allDeleted;
    } catch (error) {
      return (error as NodeJS.ErrnoException).code === 'ENOENT';
    }
  }
  restore(bytes: Uint8Array) {
    const candidate = new this.sql.Database(bytes);
    try {
      const integrity = candidate.exec('PRAGMA integrity_check');
      if (integrity[0]?.values[0]?.[0] !== 'ok') throw new Error('Tệp sao lưu bị hỏng.');
      const version = schemaOf(candidate);
      if (version === null || !(version >= 1 && version <= SCHEMA))
        throw new Error('Tệp sao lưu không tương thích với phiên bản này.');
      migrate(candidate, version);
      candidate.exec('SELECT id,name,icon,color,duration,archived,createdAt FROM library');
      candidate.exec(
        'SELECT id,libraryId,date,name,icon,color,duration,position,completed,removed,repeatId,repeats FROM daily',
      );
      candidate.exec('SELECT id,taskId,startedAt,endedAt FROM sessions');
      candidate.exec('SELECT id,taskId,createdAt,delta FROM time_adjustments');
      const settings = candidate.exec('SELECT json FROM settings WHERE id=1')[0]?.values[0]?.[0];
      if (typeof settings !== 'string') throw new Error('Tệp sao lưu thiếu cài đặt.');
      JSON.parse(settings);
      if (candidate.exec('PRAGMA foreign_key_check').length)
        throw new Error('Dữ liệu phiên không hợp lệ.');
    } catch (e) {
      candidate.close();
      throw e;
    }
    this.pause();
    writeFileSync(`${this.path}.before-restore-${Date.now()}.sqlite`, this.db.export(), {
      flush: true,
    });
    const previous = this.db;
    this.db = candidate;
    try {
      this.rollDaily(this.lastDay);
      this.persist();
      this.alarm = null;
      previous.close();
    } catch (e) {
      this.db = previous;
      candidate.close();
      throw e;
    }
  }
  close() {
    this.pause();
    this.db.close();
  }
}
