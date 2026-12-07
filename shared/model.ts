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
  completed: boolean;
  elapsed: number;
  sessionCount: number;
  removed: boolean;
}
export interface Session {
  id: string;
  taskId: string;
  startedAt: number;
  endedAt: number;
}
export interface Settings {
  autoStart: boolean;
  petVisible: boolean;
  alwaysOnTop: boolean;
  theme: 'light' | 'dark';
  language: 'vi';
  petCorner: PetCorner;
  /** Pet size as a zoom factor, PET_SCALE_MIN … PET_SCALE_MAX. */
  petScale: number;
  petX: number | null;
  petY: number | null;
}
export interface Snapshot {
  library: LibraryTask[];
  tasks: DailyTask[];
  sessions: Session[];
  settings: Settings;
  active: { taskId: string; sessionId: string; since: number } | null;
  currentTaskId: string | null;
  today: string;
  dataPath: string;
}
export type PetCorner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
export const petCorners: PetCorner[] = ['bottom-right', 'bottom-left', 'top-right', 'top-left'];
export type TaskInput = { name: string; icon: string; color: string; duration: number };
export type Command =
  | { type: 'library.save'; id?: string; task: TaskInput }
  | { type: 'library.archive'; id: string; archived: boolean }
  | { type: 'library.delete'; id: string }
  /** `index`: where to insert in today's list (default: at the end). */
  | { type: 'daily.add'; libraryId?: string; task?: TaskInput; index?: number }
  | { type: 'daily.edit'; id: string; task: TaskInput }
  | { type: 'daily.remove'; id: string }
  | { type: 'daily.complete'; id: string; completed: boolean }
  | { type: 'daily.reorder'; ids: string[] }
  | { type: 'timer.start'; id: string }
  | { type: 'timer.pause' }
  | { type: 'settings'; settings: Partial<Settings> }
  | { type: 'pet.reset' };
export interface Bridge {
  getState(): Promise<Snapshot>;
  command(command: Command): Promise<Snapshot>;
  onState(callback: (state: Snapshot) => void): () => void;
  window(action: 'minimize' | 'maximize' | 'close' | 'open' | 'quit'): Promise<void>;
  backup(): Promise<string | null>;
  restore(): Promise<boolean>;
  exportCsv(): Promise<string | null>;
  petResize(expanded: boolean): Promise<void>;
  /** The pet window follows the mouse between 'start' and 'end'; 'end' saves the position. */
  petDrag(phase: 'start' | 'end'): Promise<void>;
}
export const PET_SCALE_MIN = 0.7;
export const PET_SCALE_MAX = 1.5;
export const PET_SCALE_STEP = 0.1;
export const defaultSettings: Settings = {
  autoStart: false,
  petVisible: true,
  alwaysOnTop: true,
  theme: 'light',
  language: 'vi',
  petCorner: 'bottom-right',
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
/**
 * When the same library task was added to one day several times, its 1-based part number
 * (in list order); 0 when it appears only once.
 */
export function partNumber(task: DailyTask, tasks: DailyTask[]): number {
  if (!task.libraryId) return 0;
  const parts = tasks
    .filter((t) => t.date === task.date && !t.removed && t.libraryId === task.libraryId)
    .sort((a, b) => a.position - b.position);
  return parts.length > 1 ? parts.findIndex((t) => t.id === task.id) + 1 : 0;
}
export function elapsed(task: DailyTask, state: Snapshot, now: number): number {
  return (
    task.elapsed + (state.active?.taskId === task.id ? Math.max(0, now - state.active.since) : 0)
  );
}
