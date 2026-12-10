export interface LibraryTask {
  id: string;
  name: string;
  icon: string;
  color: string;
  duration: number;
  archived: boolean;
  createdAt: number;
}
export interface DailyTask {
  id: string;
  libraryId: string | null;
  date: string;
  name: string;
  icon: string;
  color: string;
  duration: number;
  position: number;
  repeats: boolean;
  completed: boolean;
  elapsed: number;
  sessionCount: number;
  adjustmentId: string | null;
  removed: boolean;
}
export interface Session {
  id: string;
  taskId: string;
  startedAt: number;
  endedAt: number;
}
export interface TimeAdjustment {
  id: string;
  taskId: string;
  createdAt: number;
  delta: number;
}
export const PET_KINDS = [
  'otter',
  'shiba',
  'spitz',
  'dachshund',
  'hedgehog',
  'cat',
  'rabbit',
  'redpanda',
] as const;
export type PetKind = (typeof PET_KINDS)[number];

export function isPetKind(value: unknown): value is PetKind {
  return PET_KINDS.some((pet) => pet === value);
}

export interface Settings {
  autoStart: boolean;
  petVisible: boolean;
  alwaysOnTop: boolean;
  alarmSound: boolean;
  theme: 'light' | 'dark';
  language: 'vi';
  petKind: PetKind;
  /** Pet size as a zoom factor, PET_SCALE_MIN … PET_SCALE_MAX. */
  petScale: number;
  petX: number | null;
  petY: number | null;
}
export interface Snapshot {
  library: LibraryTask[];
  tasks: DailyTask[];
  sessions: Session[];
  adjustments: TimeAdjustment[];
  settings: Settings;
  active: { taskId: string; sessionId: string; since: number } | null;
  currentTaskId: string | null;
  alarm: { taskId: string; name: string; kind: 'target' | 'completed' } | null;
  today: string;
  dataPath: string;
}
export type TaskInput = { name: string; icon: string; color: string; duration: number };
export type Command =
  | { type: 'library.save'; id?: string; task: TaskInput }
  | { type: 'library.archive'; id: string; archived: boolean }
  | { type: 'library.delete'; id: string }
  /** `index`: where to insert in today's list (default: at the end). */
  | { type: 'daily.add'; libraryId?: string; task?: TaskInput; index?: number }
  | { type: 'daily.edit'; id: string; task: TaskInput }
  | { type: 'daily.remove'; id: string }
  | { type: 'daily.repeat'; id: string; repeats: boolean }
  | { type: 'daily.complete'; id: string; completed: boolean }
  | { type: 'daily.reorder'; ids: string[] }
  | { type: 'timer.start'; id: string }
  | { type: 'timer.pause' }
  | { type: 'time.adjust'; id: string; elapsed: number; expectedAdjustmentId: string | null }
  | { type: 'time.undo'; id: string; adjustmentId: string }
  | { type: 'alarm.dismiss'; taskId: string }
  | { type: 'settings'; settings: Partial<Settings> };
export interface Bridge {
  /** The operating system, as Node.js names it: 'win32', 'linux'… */
  platform: string;
  getState(): Promise<Snapshot>;
  command(command: Command): Promise<Snapshot>;
  onState(callback: (state: Snapshot) => void): () => void;
  window(action: 'minimize' | 'maximize' | 'close' | 'open' | 'quit'): Promise<void>;
  backup(): Promise<string | null>;
  restore(): Promise<boolean>;
  /** Erase the local database and return whether every app-managed backup was removed. */
  clearData(): Promise<boolean>;
  exportCsv(): Promise<string | null>;
  petResize(mode: PetWindowMode): Promise<void>;
  onPetAlarmSide(callback: (side: PetAlarmSide) => void): () => void;
  /** The pet window follows the mouse between 'start' and 'end'; 'end' saves the position. */
  petDrag(phase: 'start' | 'end'): Promise<void>;
}
export type PetAlarmSide = 'left' | 'right' | null;
export type PetWindowMode = 'pet' | 'dock' | 'list';
export const PET_SCALE_MIN = 0.7;
export const PET_SCALE_MAX = 1.5;
export const PET_SCALE_STEP = 0.1;
export const defaultSettings: Settings = {
  autoStart: false,
  petVisible: true,
  alwaysOnTop: true,
  alarmSound: true,
  theme: 'light',
  language: 'vi',
  petKind: 'otter',
  petScale: 1,
  petX: null,
  petY: null,
};
export function dateKey(value: number | Date = Date.now()): string {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function dayDate(key: string): Date {
  return new Date(`${key}T00:00:00`);
}
export function endOfDay(value: number | Date): number {
  const day = new Date(value);
  return day.setHours(24, 0, 0, 0);
}
export function clock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
/** Recorded time as shown to people: whole seconds, so every view agrees. */
export function wholeSeconds(ms: number): number {
  return Math.max(0, Math.floor(ms / 1000) * 1000);
}
/** `h:mm`, as used for planned and spent time in the daily list. */
export function hoursMinutes(ms: number): string {
  const m = Math.floor(Math.max(0, ms) / 60000);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}
export function durationText(ms: number): string {
  ms = wholeSeconds(ms);
  const m = Math.floor(ms / 60000);
  return m >= 60
    ? `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ''}`
    : m > 0
      ? `${m} phút`
      : ms > 0
        ? `${ms / 1000} giây`
        : '0 phút';
}
export function elapsed(task: DailyTask, state: Snapshot, now: number): number {
  if (state.active?.taskId !== task.id) return task.elapsed;
  return (
    task.elapsed + Math.max(0, Math.min(now, endOfDay(state.active.since)) - state.active.since)
  );
}
