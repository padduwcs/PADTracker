import { Play, Pause, Square, ExternalLink } from 'lucide-react';
import { clock, elapsed, type DailyTask, type Snapshot } from '../../shared/model';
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

/** The other tasks of today, each one click away from starting. */
export function QuickList({
  tasks,
  current,
  run,
}: {
  tasks: DailyTask[];
  current: DailyTask | undefined;
  run: Run;
}) {
  return (
    <div className="pet-quick-list">
      {tasks
        .filter((t) => t.id !== current?.id)
        .map((t) => (
          <div key={t.id}>
            <TaskIcon task={t} small />
            <strong>{t.name}</strong>
            <button
              className="row-play"
              aria-label={`Bắt đầu ${t.name}`}
              onClick={() => run({ type: 'timer.start', id: t.id })}
            >
              <Play size={11} fill="currentColor" />
            </button>
          </div>
        ))}
      {tasks.length <= 1 && (
        <p className="pet-empty">
          {tasks.length
            ? 'Cứ tập trung vào một việc thôi.'
            : 'Thêm công việc trong PADTracker nhé.'}
        </p>
      )}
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
      <div className="quick-current">
        <TaskIcon task={current || { icon: '🌱', color: '#4d9993' }} small />
        <div className="quick-current-name">
          <span>{current?.name || 'Một ngày thật nhẹ nhàng'}</span>
          <strong>{current ? clock(elapsed(current, state, now)) : 'Chọn việc để bắt đầu'}</strong>
        </div>
        <button
          className="timer-button orange"
          disabled={!current}
          aria-label={state.active ? 'Tạm dừng' : 'Bắt đầu'}
          onClick={() =>
            current &&
            run(state.active ? { type: 'timer.pause' } : { type: 'timer.start', id: current.id })
          }
        >
          {state.active ? (
            <Pause size={17} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" />
          )}
        </button>
        <button
          className="timer-button cream"
          disabled={!state.active}
          aria-label="Dừng"
          title="Dừng tính giờ"
          onClick={() => run({ type: 'timer.stop' })}
        >
          <Square size={12} fill="currentColor" />
        </button>
      </div>
      <QuickList tasks={tasks} current={current} run={run} />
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
