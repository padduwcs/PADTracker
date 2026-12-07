import type { Snapshot, Command, LibraryTask, DailyTask } from '../shared/model';

export type Run = (command: Command) => Promise<Snapshot | null>;
export type Confirm = (value: {
  title: string;
  detail: string;
  action: () => Promise<unknown>;
}) => void;
export type Editor = { scope: 'library' | 'daily'; task?: LibraryTask | DailyTask };
