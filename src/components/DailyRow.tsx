import { useState } from 'react';
import { GripVertical, Play, Pause, Check, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { hoursMinutes, elapsed, type DailyTask, type Snapshot } from '../../shared/model';
import type { Run } from '../types';
import { TaskIcon, PopupMenu } from './ui';
import { TaskName } from './QuickPanel';
export default function DailyRow({
  task,
  state,
  now,
  run,
  edit,
  remove,
  current = false,
}: {
  current?: boolean;
  task: DailyTask;
  state: Snapshot;
  now: number;
  run: Run;
  edit: () => void;
  remove: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });
  const active = state.active?.taskId === task.id;
  const time = elapsed(task, state, now);
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      data-row
      // The whole row can be dragged with the pointer (after a 7 px move, so clicks still work);
      // the keyboard drag stays on the grip so Enter/Space on the row's buttons do not start one.
      onPointerDown={listeners?.onPointerDown as React.PointerEventHandler | undefined}
      className={`daily-row ${active ? 'active' : ''} ${current ? 'current' : ''} ${task.completed ? 'completed' : ''} ${isDragging ? 'dragging' : ''}`}
    >
      <button
        className="drag-handle"
        aria-label={`Sắp xếp ${task.name}`}
        {...attributes}
        onKeyDown={listeners?.onKeyDown as React.KeyboardEventHandler | undefined}
      >
        <GripVertical size={14} />
      </button>
      <TaskIcon task={task} small />
      <div className="daily-row-body">
        <div className="daily-row-title">
          <button className="task-name-button" onClick={edit}>
            <TaskName task={task} state={state} />
          </button>
          <span className="row-time num">
            {hoursMinutes(time)}{' '}
            <small>/ {task.duration ? hoursMinutes(task.duration * 60000) : '—'}</small>
          </span>
        </div>
        <div className="task-progress">
          <span
            style={{
              width: `${task.duration ? Math.min(100, (time / (task.duration * 60000)) * 100) : 0}%`,
              background: task.color,
            }}
          />
        </div>
      </div>
      {/* Play, complete and more sit in one row: complete and more fade in on hover, but their
          space is always kept so nothing shifts or overlaps. */}
      <div className="row-actions">
        <button
          className={`row-play ${active ? 'playing' : ''}`}
          disabled={task.completed}
          aria-label={active ? `Tạm dừng ${task.name}` : `Bắt đầu ${task.name}`}
          onClick={() =>
            run(active ? { type: 'timer.pause' } : { type: 'timer.start', id: task.id })
          }
        >
          {active ? (
            <Pause size={13} fill="currentColor" />
          ) : (
            <Play size={13} fill="currentColor" />
          )}
        </button>
        <button
          className={`complete-button ${task.completed ? 'checked' : ''}`}
          title={task.completed ? 'Đánh dấu chưa hoàn thành' : 'Đánh dấu hoàn thành'}
          aria-label={`${task.completed ? 'Mở lại' : 'Hoàn thành'} ${task.name}`}
          onClick={() => run({ type: 'daily.complete', id: task.id, completed: !task.completed })}
        >
          <Check size={14} />
        </button>
        <div className="menu-holder">
          <button
            className="icon-button row-more"
            aria-label={`Tùy chọn ${task.name}`}
            onClick={() => setMenu(!menu)}
          >
            <MoreHorizontal size={16} />
          </button>
          {menu && (
            <PopupMenu
              close={() => setMenu(false)}
              items={[
                { label: 'Chỉnh sửa', icon: <Pencil size={14} />, action: edit },
                {
                  label: 'Bỏ khỏi hôm nay',
                  icon: <Trash2 size={14} />,
                  action: remove,
                  danger: true,
                },
              ]}
            />
          )}
        </div>
      </div>
    </div>
  );
}
