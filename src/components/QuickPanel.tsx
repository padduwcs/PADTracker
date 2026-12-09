import { useState, type ReactNode } from 'react';
import { Play, Pause, ExternalLink, MoreHorizontal } from 'lucide-react';
import { clock, elapsed, type DailyTask, type Snapshot } from '../../shared/model';
import type { Notify, Run } from '../types';
import { PopupMenu, TaskIcon } from './ui';
import { TaskAlarmNotice } from './TaskAlarm';
import { completionItem } from './DailyTaskActions';
import TaskTimeControl from './TaskTimeControl';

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

/** The running (or next) task with its clock and start / pause button. */
export function CurrentTask({
  state,
  now,
  run,
  current,
  className,
  onName,
  notify,
}: {
  state: Snapshot;
  now: number;
  run: Run;
  current: DailyTask | undefined;
  className: string;
  onName?: () => void;
  notify?: Notify;
}) {
  const running = !!current && state.active?.taskId === current.id;
  const Details = onName ? 'button' : 'div';
  if (!current)
    return (
      <div className={`current-task ${className}`}>
        <Details className="current-task-empty" onClick={onName}>
          Hôm nay đã hết việc
        </Details>
      </div>
    );
  return (
    <div className={`current-task ${className}`}>
      <TaskIcon task={current} small />
      {notify ? (
        <TaskTimeControl
          key={current.id}
          task={current}
          state={state}
          now={now}
          run={run}
          notify={notify}
          layout="dock"
        >
          <Details className="current-task-name" onClick={onName} title={current.name}>
            {current.name}
          </Details>
        </TaskTimeControl>
      ) : (
        <Details className="current-task-text" onClick={onName}>
          <span>{current.name}</span>
          <strong>{clock(elapsed(current, state, now))}</strong>
        </Details>
      )}
      <button
        className="timer-button orange"
        aria-label={running ? 'Tạm dừng' : 'Bắt đầu'}
        onClick={() =>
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
  notify,
  currentTimeInDock = false,
}: {
  state: Snapshot;
  now: number;
  tasks: DailyTask[];
  current: DailyTask | undefined;
  run: Run;
  notify: Notify;
  currentTimeInDock?: boolean;
}) {
  const [menuId, setMenuId] = useState<string | null>(null);
  if (!tasks.length) return null;
  return (
    <div className="pet-quick-list">
      {tasks.map((t) => {
        const running = state.active?.taskId === t.id;
        return (
          <div key={t.id} className={t.id === current?.id ? 'current' : ''}>
            <TaskIcon task={t} small />
            <div className="quick-row-body">
              {currentTimeInDock && t.id === current?.id ? (
                <strong className="quick-task-name" title={t.name}>
                  {t.name}
                </strong>
              ) : (
                <TaskTimeControl
                  task={t}
                  state={state}
                  now={now}
                  run={run}
                  notify={notify}
                  layout="compact"
                >
                  <strong className="quick-task-name" title={t.name}>
                    {t.name}
                  </strong>
                </TaskTimeControl>
              )}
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
            <div className="menu-holder">
              <button
                className="icon-button row-more"
                aria-label={`Tùy chọn ${t.name}`}
                aria-haspopup="menu"
                aria-expanded={menuId === t.id}
                onClick={() => setMenuId(menuId === t.id ? null : t.id)}
              >
                <MoreHorizontal size={15} />
              </button>
              {menuId === t.id && (
                <PopupMenu close={() => setMenuId(null)} items={[completionItem(t, run)]} />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The flyout that opens from the PADTracker icon in the Windows notification area. */
export default function QuickPanel({
  state,
  now,
  run,
  notify,
  notice,
  error,
  dismiss,
}: {
  state: Snapshot;
  now: number;
  run: Run;
  notify: Notify;
  notice: ReactNode;
  error: string;
  dismiss: () => void;
}) {
  const { tasks, current } = quickTasks(state);
  return (
    <div className="quick-panel">
      {state.alarm ? (
        <TaskAlarmNotice alarm={state.alarm} run={run} className="quick-current" />
      ) : (
        <CurrentTask
          state={state}
          now={now}
          run={run}
          current={current}
          className="quick-current"
        />
      )}
      <QuickList
        state={state}
        now={now}
        tasks={tasks}
        current={current}
        run={run}
        notify={notify}
      />
      {notice}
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
