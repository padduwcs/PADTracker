import { useState } from 'react';
import { GripVertical, Play, Pause, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { DailyTask, Snapshot } from '../../shared/model';
import type { Notify, Run } from '../types';
import { TaskIcon, PopupMenu } from './ui';
import { RepeatTaskButton, completionItem } from './DailyTaskActions';
import TaskTimeControl from './TaskTimeControl';
export default function DailyRow({
  task,
  state,
  now,
  run,
  notify,
  edit,
  remove,
  current = false,
}: {
  current?: boolean;
  task: DailyTask;
  state: Snapshot;
  now: number;
  run: Run;
  notify: Notify;
  edit: () => void;
  remove: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });
  const active = state.active?.taskId === task.id;
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      data-row
      aria-current={current || undefined}
      // The whole row can be dragged with the pointer (after a 7 px move, so clicks still work);
      // the keyboard drag stays on the grip so Enter/Space on the row's buttons do not start one.
      onPointerDown={listeners?.onPointerDown as React.PointerEventHandler | undefined}
      className={`daily-row ${active ? 'active' : ''} ${current ? 'current' : ''} ${task.completed ? 'completed' : ''} ${isDragging ? 'dragging' : ''}`}
    >
      <button
        ref={setActivatorNodeRef}
        className="drag-handle"
        aria-label={`Sắp xếp ${task.name}`}
        {...attributes}
        onKeyDown={listeners?.onKeyDown as React.KeyboardEventHandler | undefined}
      >
        <GripVertical size={14} />
      </button>
      <TaskIcon task={task} small />
      <div className="daily-row-body">
        <TaskTimeControl task={task} state={state} now={now} run={run} notify={notify}>
          <button className="task-name-button" onClick={edit}>
            {task.name}
          </button>
        </TaskTimeControl>
      </div>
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
        <RepeatTaskButton task={task} run={run} />
        <div className="menu-holder">
          <button
            className="icon-button row-more"
            aria-label={`Tùy chọn ${task.name}`}
            aria-haspopup="menu"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <MoreHorizontal size={16} />
          </button>
          {menu && (
            <PopupMenu
              close={() => setMenu(false)}
              items={[
                completionItem(task, run),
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
