import { useState, type ReactNode } from 'react';
import {
  Plus,
  Play,
  Pause,
  Square,
  Check,
  Sparkles,
  Coffee,
  Clock3,
  Target,
  CheckCheck,
  GripVertical,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  DndContext,
  useDraggable,
  useDroppable,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  clock,
  durationText,
  elapsed,
  type Snapshot,
  type DailyTask,
  type LibraryTask,
} from '../../shared/model';
import type { Editor, Run, Confirm } from '../types';
import Otter from '../Otter';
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
  const [filter, setFilter] = useState('all');
  const library = state.library.filter((t) => !t.archived);
  const current =
    tasks.find((t) => t.id === state.active?.taskId) ||
    tasks.find((t) => t.id === state.currentTaskId && !t.completed) ||
    tasks.find((t) => !t.completed) ||
    null;
  const total = state.tasks
    .filter((t) => t.date === state.today)
    .reduce((sum, t) => sum + elapsed(t, state, now), 0);
  const planned = tasks.reduce((sum, t) => sum + t.duration * 60000, 0);
  const progress = planned ? Math.min(100, Math.round((total / planned) * 100)) : 0;
  const done = tasks.filter((t) => t.completed).length;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 7 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  async function onDragEnd(event: DragEndEvent) {
    setDragging(null);
    const { active, over } = event;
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
  const draggedTask =
    library.find((t) => `lib:${t.id}` === dragging) || tasks.find((t) => t.id === dragging);
  return (
    <DndContext
      sensors={sensors}
      onDragStart={(e: DragStartEvent) => setDragging(String(e.active.id))}
      onDragEnd={onDragEnd}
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
              <Plus size={18} />
            </button>
          </div>
          <p className="section-hint">Kéo sang để thêm vào hôm nay</p>
          <div className="library-stack">
            {library.map((t) => (
              <LibraryDrag
                key={t.id}
                task={t}
                added={tasks.some((d) => d.libraryId === t.id)}
                onAdd={() => run({ type: 'daily.add', libraryId: t.id })}
              />
            ))}
          </div>
          <div className="library-tip">
            <Sparkles size={17} />
            <p>
              Bạn tự chọn việc muốn làm.
              <br />
              Không cần một lịch trình cố định.
            </p>
          </div>
        </section>
        <div className="workspace">
          <div className="workspace-columns">
            <section className="workspace-center">
              <div className={`focus-card ${state.active ? 'is-running' : ''}`}>
                <div className="focus-illustration">
                  <div className="hero-glow" />
                  <div className="plant">
                    <span />
                    <span />
                    <span />
                    <i />
                  </div>
                  <Otter working={!!state.active} laptop />
                </div>
                <div className="focus-info">
                  <span className="focus-label">
                    <i />
                    {state.active
                      ? 'ĐANG TẬP TRUNG'
                      : current
                        ? 'SẴN SÀNG KHI BẠN MUỐN'
                        : 'MỘT CHÚT CHO RIÊNG MÌNH'}
                  </span>
                  <h2>{current?.name || 'Hôm nay, bạn muốn làm gì?'}</h2>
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
                            <Pause size={23} fill="currentColor" />
                          ) : (
                            <Play size={22} fill="currentColor" />
                          )}
                        </button>
                        <button
                          className="timer-button cream"
                          title="Đánh dấu hoàn thành"
                          aria-label="Hoàn thành công việc hiện tại"
                          onClick={() =>
                            run({ type: 'daily.complete', id: current.id, completed: true })
                          }
                        >
                          <Square size={17} fill="currentColor" />
                        </button>
                        <span>
                          {state.active ? 'Cứ thong thả, bạn nhé.' : 'Bắt đầu theo nhịp của bạn.'}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <p>
                        Chọn một việc nhỏ từ kho.
                        <br />
                        Cùng bắt đầu thật nhẹ nhàng.
                      </p>
                      <button className="hero-add" onClick={() => edit({ scope: 'daily' })}>
                        <Plus size={16} />
                        Thêm việc hôm nay
                      </button>
                    </>
                  )}
                </div>
              </div>
              <TodayDrop>
                <div className="task-list-header">
                  <h2>
                    Công việc hôm nay <span>{tasks.length}</span>
                  </h2>
                  <div className="filter-tabs">
                    {[
                      ['all', 'Tất cả'],
                      ['open', 'Đang làm'],
                      ['done', 'Đã xong'],
                    ].map(([key, label]) => (
                      <button
                        key={key}
                        onClick={() => setFilter(key)}
                        className={filter === key ? 'active' : ''}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {!tasks.length ? (
                  <div className="empty-workspace">
                    <div className="empty-drop-icon">
                      <Plus size={25} />
                    </div>
                    <h3>Một ngày, rất nhiều khả năng</h3>
                    <p>
                      Kéo công việc từ kho vào đây hoặc thêm một việc mới.
                      <br />
                      Bạn có thể bắt đầu bất cứ lúc nào.
                    </p>
                    <button className="text-button" onClick={() => edit({ scope: 'daily' })}>
                      <Plus size={15} />
                      Thêm công việc riêng cho hôm nay
                    </button>
                  </div>
                ) : (
                  <SortableContext
                    items={tasks.map((t) => t.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="daily-list">
                      {tasks
                        .filter(
                          (t) =>
                            filter === 'all' || (filter === 'done' ? t.completed : !t.completed),
                        )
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
                                detail:
                                  'Thời gian đã ghi nhận vẫn được giữ trong lịch sử. Công việc trong kho không bị ảnh hưởng.',
                                action: () => run({ type: 'daily.remove', id: t.id }),
                              })
                            }
                          />
                        ))}
                    </div>
                    {!tasks.some(
                      (t) => filter === 'all' || (filter === 'done' ? t.completed : !t.completed),
                    ) && (
                      <div className="small-empty">
                        {filter === 'done'
                          ? 'Những việc hoàn thành sẽ xuất hiện ở đây.'
                          : 'Bạn đã hoàn thành mọi việc. Nghỉ một chút nhé!'}
                      </div>
                    )}
                  </SortableContext>
                )}
                {!!tasks.length && (
                  <button className="add-daily" onClick={() => edit({ scope: 'daily' })}>
                    <Plus size={17} />
                    Thêm một công việc
                  </button>
                )}
              </TodayDrop>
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
                    <span>thời gian dự kiến</span>
                  </div>
                </div>
                <p className="progress-caption">
                  {done ? `${done} công việc đã hoàn thành` : 'Từng chút một, cũng là tiến bộ.'}
                </p>
                <div className="metric-row">
                  <div className="metric-icon">
                    <Clock3 size={21} />
                  </div>
                  <div>
                    <span>Đã thực hiện</span>
                    <strong>{durationText(total)}</strong>
                  </div>
                </div>
                <div className="metric-row">
                  <div className="metric-icon">
                    <Target size={21} />
                  </div>
                  <div>
                    <span>Dự kiến hôm nay</span>
                    <strong>{durationText(planned)}</strong>
                  </div>
                </div>
                <div className="metric-row">
                  <div className="metric-icon">
                    <CheckCheck size={21} />
                  </div>
                  <div>
                    <span>Đã hoàn thành</span>
                    <strong>
                      {done} / {tasks.length} công việc
                    </strong>
                  </div>
                </div>
              </section>
              <div className="gentle-note">
                <Coffee size={23} />
                <p>
                  Thời gian là để ghi nhận,
                  <br />
                  không phải để vội vàng.
                </p>
                <span>Cứ theo nhịp của bạn.</span>
              </div>
            </aside>
          </div>
        </div>
      </div>
      <DragOverlay>
        {draggedTask && (
          <div className="library-mini drag-preview">
            <TaskIcon task={draggedTask} small />
            <strong>{draggedTask.name}</strong>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
function TodayDrop({ children }: { children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'today-drop' });
  return (
    <div ref={setNodeRef} className={`today-drop ${isOver ? 'drag-over' : ''}`}>
      {children}
    </div>
  );
}
function LibraryDrag({
  task,
  added,
  onAdd,
}: {
  task: LibraryTask;
  added: boolean;
  onAdd: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `lib:${task.id}`,
    disabled: added,
  });
  return (
    <div
      ref={setNodeRef}
      className={`library-mini ${added ? 'added' : ''} ${isDragging ? 'dragging' : ''}`}
    >
      <div className="library-drag-handle" {...listeners} {...attributes}>
        <TaskIcon task={task} small />
        <span>
          {task.name}
          <small>
            {task.duration ? durationText(task.duration * 60000) : 'Không đặt thời lượng'}
          </small>
        </span>
      </div>
      <button
        aria-label={added ? `${task.name} đã có trong hôm nay` : `Thêm ${task.name} vào hôm nay`}
        title={added ? 'Đã có trong hôm nay' : 'Thêm vào hôm nay'}
        disabled={added}
        onClick={onAdd}
      >
        {added ? <Check size={14} /> : <Plus size={15} />}
      </button>
    </div>
  );
}
function DailyRow({
  task,
  state,
  now,
  run,
  edit,
  remove,
}: {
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
      className={`daily-row ${active ? 'active' : ''} ${task.completed ? 'completed' : ''} ${isDragging ? 'dragging' : ''}`}
    >
      <button
        className="drag-handle"
        aria-label={`Sắp xếp ${task.name}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical size={16} />
      </button>
      <TaskIcon task={task} small />
      <div className="daily-row-body">
        <div className="daily-row-title">
          <button className="task-name-button" onClick={edit}>
            {task.name}
          </button>
          <span className="row-time">
            {clock(time).slice(0, -3)}{' '}
            <small>
              /{' '}
              {task.duration
                ? `${Math.floor(task.duration / 60)}:${String(task.duration % 60).padStart(2, '0')}`
                : '—'}
            </small>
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
      <button
        className={`row-play ${active ? 'playing' : ''}`}
        disabled={task.completed}
        aria-label={active ? `Tạm dừng ${task.name}` : `Bắt đầu ${task.name}`}
        onClick={() => run(active ? { type: 'timer.pause' } : { type: 'timer.start', id: task.id })}
      >
        {task.completed ? (
          <Check size={16} />
        ) : active ? (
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
        <Check size={15} />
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
  );
}
