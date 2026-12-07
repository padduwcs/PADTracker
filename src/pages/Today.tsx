import { useState } from 'react';
import {
  Plus,
  Play,
  Pause,
  Square,
  Check,
  Clock3,
  Target,
  MoreHorizontal,
  Pencil,
  Trash2,
  ArrowDown,
} from 'lucide-react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragEndEvent,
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
  wholeSeconds,
  type Snapshot,
  type DailyTask,
  type LibraryTask,
} from '../../shared/model';
import type { Editor, Run, Confirm } from '../types';
import Otter from '../Otter';
import DailyRow from '../components/DailyRow';
import { TaskIcon, PopupMenu } from '../components/ui';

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
  async function end({ active, over }: DragEndEvent) {
    setDragging(null);
    if (!over) return;
    if (String(active.id).startsWith('lib:')) {
      if (over.id === 'today-drop' || tasks.some((t) => t.id === over.id))
        await run({ type: 'daily.add', libraryId: String(active.id).slice(4) });
    } else if (active.id !== over.id && tasks.some((t) => t.id === over.id)) {
      const ids = tasks.map((t) => t.id);
      await run({
        type: 'daily.reorder',
        ids: arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))),
      });
    }
  }
  const dragged =
    library.find((t) => `lib:${t.id}` === dragging) || tasks.find((t) => t.id === dragging);
  return (
    <DndContext
      sensors={sensors}
      onDragStart={(e) => setDragging(String(e.active.id))}
      onDragEnd={end}
      onDragCancel={() => setDragging(null)}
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
                        <button
                          className="timer-button cream"
                          aria-label="Dừng"
                          title="Dừng tính giờ (thời gian đã ghi vẫn được giữ)"
                          disabled={state.active?.taskId !== current.id}
                          onClick={() => run({ type: 'timer.stop' })}
                        >
                          <Square size={16} fill="currentColor" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p>Thêm việc mới hoặc kéo từ kho bên trái.</p>
                      <button className="hero-add" onClick={() => edit({ scope: 'daily' })}>
                        <Plus size={15} />
                        Thêm công việc
                      </button>
                    </>
                  )}
                </div>
              </div>
              <DailyDrop>
                {tasks.length ? (
                  <SortableContext
                    items={tasks.map((t) => t.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="daily-list">
                      {tasks
                        .filter((t) => t.id !== current?.id)
                        .map((t) => (
                          <DailyRow
                            key={t.id}
                            task={t}
                            state={state}
                            now={now}
                            run={run}
                            edit={() => edit({ scope: 'daily', task: t })}
                            remove={() =>
                              confirm({
                                title: 'Bỏ công việc khỏi hôm nay?',
                                detail: 'Thời gian đã ghi nhận vẫn được giữ trong lịch sử.',
                                action: () => run({ type: 'daily.remove', id: t.id }),
                              })
                            }
                          />
                        ))}
                    </div>
                  </SortableContext>
                ) : (
                  <div className="empty-workspace">
                    <Plus size={24} />
                    <p>Kéo việc từ kho vào đây</p>
                    <button className="text-button" onClick={() => edit({ scope: 'daily' })}>
                      Hoặc thêm công việc mới
                    </button>
                  </div>
                )}
                {!!tasks.length && (
                  <button className="add-daily" onClick={() => edit({ scope: 'daily' })}>
                    <Plus size={15} />
                    Thêm công việc
                    <small>· hoặc kéo từ kho vào đây</small>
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
      <DragOverlay>
        {dragged && (
          <div className="library-mini drag-preview">
            <TaskIcon task={dragged} small />
            <strong>{dragged.name}</strong>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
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
}: {
  task: LibraryTask;
  count: number;
  onAdd: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `lib:${task.id}` });
  return (
    <div
      ref={setNodeRef}
      className={`library-mini ${count ? 'added' : ''} ${isDragging ? 'dragging' : ''}`}
    >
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
