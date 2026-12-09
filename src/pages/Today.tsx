import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Plus,
  Play,
  Pause,
  TriangleAlert,
  MoreHorizontal,
  Pencil,
  Trash2,
  ArrowDown,
  Minus,
  Clock3,
  Target,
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
  type Snapshot,
  type DailyTask,
  type LibraryTask,
} from '../../shared/model';
import { dailyPlan } from '../../shared/dailyPlan';
import type { Editor, Run, Confirm, Notify } from '../types';
import Otter from '../Otter';
import DailyRow from '../components/DailyRow';
import { RepeatTaskButton, completionItem } from '../components/DailyTaskActions';
import { TaskIcon, PopupMenu } from '../components/ui';
import { removeOnePart } from '../libraryParts';

const isLibraryDrag = (id: unknown) => String(id).startsWith('lib:');
const outstandingTime = (ms: number) =>
  durationText(ms < 60000 ? Math.ceil(ms / 1000) * 1000 : Math.ceil(ms / 60000) * 60000);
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
  header,
  state,
  now,
  tasks,
  run,
  notify,
  edit,
  confirm,
}: {
  header: ReactNode;
  state: Snapshot;
  now: number;
  tasks: DailyTask[];
  run: Run;
  notify: Notify;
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
  const running = !!current && state.active?.taskId === current.id;
  const plan = dailyPlan(state, now);
  function remove(task: DailyTask) {
    confirm({
      title: 'Bỏ công việc khỏi hôm nay?',
      detail: task.repeats
        ? 'Thời gian đã ghi vẫn nằm trong lịch sử. Việc này sẽ xuất hiện lại vào ngày mai.'
        : 'Thời gian đã ghi nhận vẫn được giữ trong lịch sử.',
      action: () => run({ type: 'daily.remove', id: task.id }),
    });
  }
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
      const result = await run({ type: 'daily.reorder', ids: next });
      if (!result) setOrder(null);
    }
  }
  const draggedLibrary = library.find((t) => `lib:${t.id}` === dragging);
  const draggedTask = tasks.find((t) => t.id === dragging);
  const spent = current ? elapsed(current, state, now) : 0;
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
        <section className="today-library" aria-label="Kho công việc">
          <div className="section-title">
            <h2>Kho công việc</h2>
            <button
              className="round-button"
              aria-label="Tạo công việc trong kho"
              title="Tạo công việc trong kho"
              onClick={() => edit({ scope: 'library' })}
            >
              <Plus size={16} />
            </button>
          </div>
          <div className="library-stack">
            {library.map((t) => (
              <LibraryDrag
                key={t.id}
                task={t}
                added={tasks.some((d) => d.libraryId === t.id)}
                onAdd={() => run({ type: 'daily.add', libraryId: t.id })}
                onRemoveOne={() => removeOnePart(state, run, confirm, t.id, t.name)}
              />
            ))}
          </div>
        </section>
        <div className="today-main">
          {header}
          <div className="today-columns">
            <section className="today-center">
              <div className="focus-card">
                <Otter laptop />
                {current && (
                  <div className="menu-holder focus-menu">
                    <button
                      className="icon-button"
                      aria-label={`Tùy chọn ${current.name}`}
                      aria-haspopup="menu"
                      aria-expanded={currentMenu}
                      onClick={() => setCurrentMenu(!currentMenu)}
                    >
                      <MoreHorizontal size={18} />
                    </button>
                    {currentMenu && (
                      <PopupMenu
                        close={() => setCurrentMenu(false)}
                        items={[
                          completionItem(current, run),
                          {
                            label: 'Chỉnh sửa',
                            icon: <Pencil size={14} />,
                            action: () => edit({ scope: 'daily', task: current }),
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
                            action: () => remove(current),
                          },
                        ]}
                      />
                    )}
                  </div>
                )}
                <div className="focus-info">
                  {current ? (
                    <>
                      <h2>
                        <button
                          title="Chỉnh sửa công việc"
                          onClick={() => edit({ scope: 'daily', task: current })}
                        >
                          {current.name}
                        </button>
                      </h2>
                      <div className="focus-time num">{clock(spent)}</div>
                      {current.duration > 0 && spent >= current.duration * 60000 && (
                        <span className="focus-target-reached">Đạt mục tiêu</span>
                      )}
                      <div className="focus-controls">
                        <button
                          className="timer-button orange"
                          aria-label={running ? 'Tạm dừng' : 'Bắt đầu'}
                          title={running ? 'Tạm dừng' : 'Bắt đầu'}
                          onClick={() =>
                            run(
                              running
                                ? { type: 'timer.pause' }
                                : { type: 'timer.start', id: current.id },
                            )
                          }
                        >
                          {running ? (
                            <Pause size={20} fill="currentColor" />
                          ) : (
                            <Play size={19} fill="currentColor" />
                          )}
                        </button>
                        <RepeatTaskButton task={current} run={run} focus />
                      </div>
                    </>
                  ) : (
                    <>
                      <h2>{tasks.length ? 'Xong hết việc hôm nay' : 'Chưa có việc nào'}</h2>
                      {!tasks.length && (
                        <button className="hero-add" onClick={() => edit({ scope: 'daily' })}>
                          <Plus size={15} />
                          Thêm công việc
                        </button>
                      )}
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
                            notify={notify}
                            current={t.id === current?.id}
                            edit={() => edit({ scope: 'daily', task: t })}
                            remove={() => remove(t)}
                          />
                        </div>
                      ))}
                      {slot !== null && slot >= list.length && <DropSlot />}
                    </div>
                  </SortableContext>
                ) : library.length ? (
                  <div className="empty-workspace">Thả công việc từ kho vào đây</div>
                ) : null}
                {!!list.length && (
                  <button className="add-daily" onClick={() => edit({ scope: 'daily' })}>
                    <Plus size={14} />
                    Thêm công việc
                  </button>
                )}
              </DailyDrop>
            </section>
            <aside className="panel progress-panel" aria-labelledby="daily-progress-title">
              <h2 id="daily-progress-title">
                {plan.planned ? 'Tiến độ hôm nay' : 'Thời gian hôm nay'}
              </h2>
              {plan.planned > 0 && (
                <div
                  className="progress-ring"
                  role="img"
                  aria-label={`Đã đạt ${plan.progress}% mục tiêu thời gian`}
                  style={{ '--progress': `${plan.progress}%` } as React.CSSProperties}
                >
                  <div>
                    <strong className="num">
                      {plan.progress}
                      <small>%</small>
                    </strong>
                  </div>
                </div>
              )}
              <dl className="progress-totals">
                <div>
                  <dt>
                    <Clock3 size={17} aria-hidden="true" />
                    Đã làm
                  </dt>
                  <dd
                    className="num"
                    title={
                      plan.flexible > 0 ? `Gồm ${durationText(plan.flexible)} linh hoạt` : undefined
                    }
                  >
                    {durationText(plan.total)}
                  </dd>
                </div>
                {plan.planned > 0 && (
                  <div>
                    <dt>
                      <Target size={17} aria-hidden="true" />
                      Mục tiêu
                    </dt>
                    <dd
                      className="num"
                      title={`Đã đạt ${durationText(plan.credited)}${plan.remaining > 0 ? ` · Còn ${outstandingTime(plan.remaining)}` : ''}`}
                    >
                      {durationText(plan.planned)}
                    </dd>
                  </div>
                )}
              </dl>
              {(plan.dayOverage > 0 || plan.shortfall > 0) && (
                <div className="plan-warning" role="note">
                  <TriangleAlert size={17} aria-hidden="true" />
                  <div>
                    {plan.dayOverage > 0 && (
                      <p title={`Vượt ${durationText(plan.dayOverage)}`}>Vượt 24 giờ</p>
                    )}
                    {plan.shortfall > 0 && (
                      <p title={`Còn ${durationText(plan.timeLeft)} đến hết ngày`}>
                        Thiếu {outstandingTime(plan.shortfall)}
                      </p>
                    )}
                  </div>
                </div>
              )}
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
                <span className="task-name-button">{draggedTask.name}</span>
                <span className="row-time num">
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
  added,
  onAdd,
  onRemoveOne,
}: {
  task: LibraryTask;
  added: boolean;
  onAdd: () => void;
  onRemoveOne: () => void;
}) {
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: `lib:${task.id}` });
  const [menu, setMenu] = useState(false);
  return (
    <div
      ref={setNodeRef}
      className={`library-mini menu-holder ${isDragging ? 'dragging' : ''}`}
      onContextMenu={(e) => {
        if (e.defaultPrevented) return;
        e.preventDefault();
        setMenu(true);
      }}
    >
      {menu && (
        <PopupMenu
          close={() => setMenu(false)}
          items={[
            {
              label: 'Thêm vào hôm nay',
              icon: <Plus size={14} />,
              action: onAdd,
            },
            ...(added
              ? [
                  {
                    label: 'Bỏ khỏi hôm nay',
                    icon: <Minus size={14} />,
                    action: onRemoveOne,
                  },
                ]
              : []),
          ]}
        />
      )}
      <div className="library-drag-handle" onPointerDown={(e) => listeners?.onPointerDown?.(e)}>
        <TaskIcon task={task} small />
        <span className="library-name" title={task.name}>
          {task.name}
        </span>
      </div>
      <button
        className="library-add"
        aria-label={`Thêm ${task.name} vào hôm nay`}
        title="Thêm vào hôm nay"
        onClick={onAdd}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}
