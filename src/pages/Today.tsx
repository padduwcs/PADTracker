import { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Play,
  Pause,
  Check,
  Clock3,
  Target,
  MoreHorizontal,
  Pencil,
  Trash2,
  ArrowDown,
  Minus,
} from 'lucide-react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
  arrayMove,
} from '@dnd-kit/sortable';
import {
  clock,
  durationText,
  elapsed,
  hoursMinutes,
  wholeSeconds,
  type Snapshot,
  type DailyTask,
  type LibraryTask,
} from '../../shared/model';
import type { Editor, Run, Confirm } from '../types';
import Otter from '../Otter';
import DailyRow from '../components/DailyRow';
import { TaskIcon, PopupMenu } from '../components/ui';
import { removeOnePart } from '../libraryParts';
import { TaskName } from '../components/QuickPanel';

const isLibraryDrag = (id: unknown) => String(id).startsWith('lib:');
/**
 * Library tasks count as over the list while the pointer is inside it; rows being reordered
 * snap to the nearest row centre, which feels steadier than rectangle overlap.
 */
const collision: CollisionDetection = (args) =>
  isLibraryDrag(args.active.id)
    ? pointerWithin(args)
    : closestCenter({
        ...args,
        droppableContainers: args.droppableContainers.filter((c) => c.id !== 'today-drop'),
      });

export default function Today({
  state,
  now,
  tasks,
  run,
  edit,
  confirm,
}: {
  state: Snapshot;
  now: number;
  tasks: DailyTask[];
  run: Run;
  edit: (e: Editor) => void;
  confirm: Confirm;
}) {
  const [dragging, setDragging] = useState<string | null>(null);
  const [currentMenu, setCurrentMenu] = useState(false);
  /** Where a library task being dragged would be inserted; a gap opens there. */
  const [slot, setSlot] = useState<number | null>(null);
  /** The order just dropped, shown until the saved order comes back (no snap-back). */
  const [order, setOrder] = useState<string[] | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const saved = tasks.map((t) => t.id).join();
  useEffect(() => setOrder(null), [saved]);
  const list = order ? order.map((id) => tasks.find((t) => t.id === id)!).filter(Boolean) : tasks;
  const library = state.library.filter((t) => !t.archived);
  const current =
    tasks.find((t) => t.id === state.active?.taskId) ||
    tasks.find((t) => t.id === state.currentTaskId && !t.completed) ||
    tasks.find((t) => !t.completed);
  const total = wholeSeconds(
    state.tasks
      .filter((t) => t.date === state.today)
      .reduce((sum, t) => sum + elapsed(t, state, now), 0),
  );
  const planned = tasks.reduce((sum, t) => sum + t.duration * 60000, 0);
  const progress = planned ? Math.min(100, Math.round((total / planned) * 100)) : 0;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 7 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  /** Index among the rows for a pointer at `y`: rows whose middle is above it come first. */
  function slotAt(y: number) {
    const rows = [...(listRef.current?.querySelectorAll('[data-row]') ?? [])];
    return rows.filter((r) => {
      const box = r.getBoundingClientRect();
      return box.top + box.height / 2 < y;
    }).length;
  }
  function move(e: DragMoveEvent) {
    if (!isLibraryDrag(e.active.id)) return;
    if (!e.over) return setSlot(null);
    const start = e.activatorEvent as PointerEvent;
    setSlot(slotAt(start.clientY + e.delta.y));
  }
  async function end({ active, over }: DragEndEvent) {
    setDragging(null);
    if (isLibraryDrag(active.id)) {
      const index = slot;
      if (over && index !== null)
        await run({ type: 'daily.add', libraryId: String(active.id).slice(4), index });
      setSlot(null);
    } else if (over && active.id !== over.id && list.some((t) => t.id === over.id)) {
      const ids = list.map((t) => t.id);
      const next = arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
      setOrder(next);
      await run({ type: 'daily.reorder', ids: next });
    }
  }
  const draggedLibrary = library.find((t) => `lib:${t.id}` === dragging);
  const draggedTask = tasks.find((t) => t.id === dragging);
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={(e) => setDragging(String(e.active.id))}
      onDragMove={move}
      onDragEnd={end}
      onDragCancel={() => {
        setDragging(null);
        setSlot(null);
      }}
    >
      <div className="today-layout">
        <section className="today-library">
          <div className="section-title">
            <h2>Kho công việc</h2>
            <button
              className="round-button"
              aria-label="Tạo công việc trong kho"
              onClick={() => edit({ scope: 'library' })}
            >
              <Plus size={20} />
            </button>
          </div>
          <div className="library-stack">
            {library.map((t) => (
              <LibraryDrag
                key={t.id}
                task={t}
                count={tasks.filter((d) => d.libraryId === t.id).length}
                onAdd={() => run({ type: 'daily.add', libraryId: t.id })}
                onRemoveOne={() => removeOnePart(state, run, confirm, t.id, t.name)}
              />
            ))}
          </div>
        </section>
        <div className="workspace">
          <div className="workspace-columns">
            <section className="workspace-center">
              <div className={`focus-card ${state.active ? 'is-running' : ''}`}>
                {current && (
                  <div className="menu-holder focus-menu">
                    <button
                      className="icon-button"
                      aria-label={`Tùy chọn ${current.name}`}
                      onClick={() => setCurrentMenu(!currentMenu)}
                    >
                      <MoreHorizontal size={18} />
                    </button>
                    {currentMenu && (
                      <PopupMenu
                        close={() => setCurrentMenu(false)}
                        items={[
                          {
                            label: 'Chỉnh sửa',
                            icon: <Pencil size={14} />,
                            action: () => edit({ scope: 'daily', task: current }),
                          },
                          {
                            label: 'Đánh dấu hoàn thành',
                            icon: <Check size={14} />,
                            action: () => {
                              void run({ type: 'daily.complete', id: current.id, completed: true });
                            },
                          },
                          {
                            label: 'Đưa xuống cuối',
                            icon: <ArrowDown size={14} />,
                            action: () => {
                              void run({
                                type: 'daily.reorder',
                                ids: [
                                  ...tasks.filter((t) => t.id !== current.id).map((t) => t.id),
                                  current.id,
                                ],
                              });
                            },
                          },
                          {
                            label: 'Bỏ khỏi hôm nay',
                            icon: <Trash2 size={14} />,
                            danger: true,
                            action: () =>
                              confirm({
                                title: 'Bỏ công việc khỏi hôm nay?',
                                detail: 'Thời gian đã ghi nhận vẫn được giữ trong lịch sử.',
                                action: () => run({ type: 'daily.remove', id: current.id }),
                              }),
                          },
                        ]}
                      />
                    )}
                  </div>
                )}
                <div className="focus-illustration">
                  <Otter laptop working={!!state.active} />
                </div>
                <div className="focus-info">
                  <h2>
                    {current ? (
                      <button onClick={() => edit({ scope: 'daily', task: current })}>
                        {current.name}
                      </button>
                    ) : (
                      'Chưa có việc nào'
                    )}
                  </h2>
                  {current ? (
                    <>
                      <div className="focus-time">{clock(elapsed(current, state, now))}</div>
                      <div className="focus-controls">
                        <button
                          className="timer-button orange"
                          aria-label={state.active ? 'Tạm dừng' : 'Bắt đầu'}
                          onClick={() =>
                            run(
                              state.active
                                ? { type: 'timer.pause' }
                                : { type: 'timer.start', id: current.id },
                            )
                          }
                        >
                          {state.active ? (
                            <Pause size={22} fill="currentColor" />
                          ) : (
                            <Play size={21} fill="currentColor" />
                          )}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <button className="hero-add" onClick={() => edit({ scope: 'daily' })}>
                        <Plus size={15} />
                        Thêm công việc
                      </button>
                    </>
                  )}
                </div>
              </div>
              <DailyDrop>
                {list.length || slot !== null ? (
                  <SortableContext
                    items={list.map((t) => t.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="daily-list" ref={listRef}>
                      {list.map((t, i) => (
                        <div key={t.id} className="daily-list-item">
                          {slot === i && <DropSlot />}
                          <DailyRow
                            task={t}
                            state={state}
                            now={now}
                            run={run}
                            current={t.id === current?.id}
                            edit={() => edit({ scope: 'daily', task: t })}
                            remove={() =>
                              confirm({
                                title: 'Bỏ công việc khỏi hôm nay?',
                                detail: 'Thời gian đã ghi nhận vẫn được giữ trong lịch sử.',
                                action: () => run({ type: 'daily.remove', id: t.id }),
                              })
                            }
                          />
                        </div>
                      ))}
                      {slot !== null && slot >= list.length && <DropSlot />}
                    </div>
                  </SortableContext>
                ) : (
                  <div className="empty-workspace">
                    <p>Kéo việc từ kho vào đây hoặc</p>
                    <button className="text-button" onClick={() => edit({ scope: 'daily' })}>
                      <Plus size={14} />
                      Thêm công việc mới
                    </button>
                  </div>
                )}
                {!!list.length && (
                  <button className="add-daily" onClick={() => edit({ scope: 'daily' })}>
                    <Plus size={14} />
                    Thêm công việc
                  </button>
                )}
              </DailyDrop>
            </section>
            <aside className="progress-column">
              <section className="panel progress-panel">
                <h2>Tiến độ hôm nay</h2>
                <div
                  className="progress-ring"
                  style={{ '--progress': `${progress}%` } as React.CSSProperties}
                >
                  <div>
                    <strong>
                      {progress}
                      <small>%</small>
                    </strong>
                  </div>
                </div>
                <div className="metric-row">
                  <Clock3 size={24} />
                  <div>
                    <span>Đã thực hiện</span>
                    <strong>{durationText(total)}</strong>
                  </div>
                </div>
                <div className="metric-row">
                  <Target size={24} />
                  <div>
                    <span>Mục tiêu</span>
                    <strong>{durationText(planned)}</strong>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </div>
      {/* A dropped library task appears in its slot, so the overlay should not fly back. */}
      <DragOverlay dropAnimation={draggedLibrary ? null : undefined}>
        {draggedLibrary && (
          <div className="library-mini drag-preview">
            <TaskIcon task={draggedLibrary} small />
            <span>{draggedLibrary.name}</span>
          </div>
        )}
        {draggedTask && (
          <div className="daily-row drag-preview-row">
            <TaskIcon task={draggedTask} small />
            <div className="daily-row-body">
              <div className="daily-row-title">
                <span className="task-name-button">
                  <TaskName task={draggedTask} state={state} />
                </span>
                <span className="row-time">
                  {hoursMinutes(elapsed(draggedTask, state, now))}{' '}
                  <small>
                    / {draggedTask.duration ? hoursMinutes(draggedTask.duration * 60000) : '—'}
                  </small>
                </span>
              </div>
            </div>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
function DropSlot() {
  return <div className="drop-slot" aria-hidden="true" />;
}
function DailyDrop({ children }: { children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'today-drop' });
  return (
    <div ref={setNodeRef} className={`today-drop ${isOver ? 'drag-over' : ''}`}>
      {children}
    </div>
  );
}
/** A library task in Today's side list: drag it in, or press + (again for another part). */
function LibraryDrag({
  task,
  count,
  onAdd,
  onRemoveOne,
}: {
  task: LibraryTask;
  count: number;
  onAdd: () => void;
  onRemoveOne: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `lib:${task.id}` });
  const [menu, setMenu] = useState(false);
  return (
    <div
      ref={setNodeRef}
      className={`library-mini menu-holder ${count ? 'added' : ''} ${isDragging ? 'dragging' : ''}`}
      onContextMenu={(e) => {
        e.preventDefault();
        setMenu(true);
      }}
    >
      {menu && (
        <PopupMenu
          close={() => setMenu(false)}
          items={[
            {
              label: count ? 'Thêm một lần nữa' : 'Thêm vào hôm nay',
              icon: <Plus size={14} />,
              action: onAdd,
            },
            ...(count
              ? [
                  {
                    label: 'Bỏ một lần khỏi hôm nay',
                    icon: <Minus size={14} />,
                    action: onRemoveOne,
                  },
                ]
              : []),
          ]}
        />
      )}
      <div className="library-drag-handle" {...listeners} {...attributes}>
        <span className="library-icon">
          <TaskIcon task={task} small />
          {count > 0 && (
            <i className="library-count" title={`Đã thêm ${count} lần hôm nay`}>
              {count}
            </i>
          )}
        </span>
        <span>{task.name}</span>
      </div>
      <button
        aria-label={`Thêm ${task.name} vào hôm nay`}
        title={count ? 'Thêm một lần nữa' : 'Thêm vào hôm nay'}
        onClick={onAdd}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
