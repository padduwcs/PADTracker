import { Play, Pause, ExternalLink } from 'lucide-react';
import {
  clock,
  elapsed,
  hoursMinutes,
  partNumber,
  type DailyTask,
  type Snapshot,
} from '../../shared/model';
import type { Run } from '../types';
import { TaskIcon } from './ui';

/** Today's unfinished tasks in order, and the one the timer is on (or will start on). */
export function quickTasks(state: Snapshot) {
  const tasks = state.tasks
    .filter((t) => t.date === state.today && !t.removed && !t.completed)
    .sort((a, b) => a.position - b.position);
  const current =
    tasks.find((t) => t.id === state.active?.taskId) ||
    tasks.find((t) => t.id === state.currentTaskId) ||
    tasks[0];
  return { tasks, current };
}

/** "Học tiếng Anh" or, when it was added several times today, "Học tiếng Anh · lần 2". */
export function TaskName({ task, state }: { task: DailyTask; state: Snapshot }) {
  const part = partNumber(task, state.tasks);
  return (
    <>
      {task.name}
      {part > 0 && <em className="part-tag">lần {part}</em>}
    </>
  );
}

/** Time spent against the plan, as text and as a bar in the task's colour. */
export function TaskProgress({
  task,
  state,
  now,
  showTime = true,
}: {
  task: DailyTask;
  state: Snapshot;
  now: number;
  showTime?: boolean;
}) {
  const spent = elapsed(task, state, now);
  const planned = task.duration * 60000;
  const share = planned ? Math.min(1, spent / planned) : 0;
  return (
    <div className="mini-progress">
      <div className="task-progress">
        <span style={{ width: `${share * 100}%`, background: task.color }} />
      </div>
      {showTime && (
        <small>
          {hoursMinutes(spent)} / {planned ? hoursMinutes(planned) : '—'}
        </small>
      )}
    </div>
  );
}

/** The running (or next) task with its clock, progress and one start / pause button. */
export function CurrentTask({
  state,
  now,
  run,
  current,
  className,
  onName,
}: {
  state: Snapshot;
  now: number;
  run: Run;
  current: DailyTask | undefined;
  className: string;
  onName?: () => void;
}) {
  const running = !!current && state.active?.taskId === current.id;
  return (
    <div className={`current-task ${className}`}>
      {current ? <TaskIcon task={current} small /> : <span className="current-empty-icon" />}
      <button className="current-task-text" onClick={onName} tabIndex={onName ? 0 : -1}>
        <span>{current ? <TaskName task={current} state={state} /> : 'Chưa có việc nào'}</span>
        <strong>{current ? clock(elapsed(current, state, now)) : '00:00:00'}</strong>
        {current && <TaskProgress task={current} state={state} now={now} showTime={false} />}
      </button>
      <button
        className="timer-button orange"
        disabled={!current}
        aria-label={running ? 'Tạm dừng' : 'Bắt đầu'}
        onClick={() =>
          current &&
          run(running ? { type: 'timer.pause' } : { type: 'timer.start', id: current.id })
        }
      >
        {running ? <Pause size={16} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
      </button>
    </div>
  );
}

/**
 * All of today's unfinished tasks with their progress. The selected one stays in the list
 * (marked), so the list never reshuffles under the pointer when you pick a task.
 */
export function QuickList({
  state,
  now,
  tasks,
  current,
  run,
}: {
  state: Snapshot;
  now: number;
  tasks: DailyTask[];
  current: DailyTask | undefined;
  run: Run;
}) {
  return (
    <div className="pet-quick-list">
      {tasks.map((t) => {
        const running = state.active?.taskId === t.id;
        return (
          <div key={t.id} className={t.id === current?.id ? 'current' : ''}>
            <TaskIcon task={t} small />
            <div className="quick-row-body">
              <strong>
                <TaskName task={t} state={state} />
              </strong>
              <TaskProgress task={t} state={state} now={now} />
            </div>
            <button
              className={`row-play ${running ? 'playing' : ''}`}
              aria-label={running ? `Tạm dừng ${t.name}` : `Bắt đầu ${t.name}`}
              onClick={() =>
                run(running ? { type: 'timer.pause' } : { type: 'timer.start', id: t.id })
              }
            >
              {running ? (
                <Pause size={11} fill="currentColor" />
              ) : (
                <Play size={11} fill="currentColor" />
              )}
            </button>
          </div>
        );
      })}
      {!tasks.length && <p className="pet-empty">Hôm nay không còn việc nào chưa xong.</p>}
    </div>
  );
}

/** The flyout that opens from the PADTracker icon in the Windows notification area. */
export default function QuickPanel({
  state,
  now,
  run,
  error,
  dismiss,
}: {
  state: Snapshot;
  now: number;
  run: Run;
  error: string;
  dismiss: () => void;
}) {
  const { tasks, current } = quickTasks(state);
  return (
    <div className="quick-panel">
      <CurrentTask state={state} now={now} run={run} current={current} className="quick-current" />
      <QuickList state={state} now={now} tasks={tasks} current={current} run={run} />
      <button className="soft-button quick-open" onClick={() => window.pad.window('open')}>
        <ExternalLink size={15} />
        Mở PADTracker
      </button>
      {error && (
        <button className="pet-error" onClick={dismiss}>
          {error}
        </button>
      )}
    </div>
  );
}
