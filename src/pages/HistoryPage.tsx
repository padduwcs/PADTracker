import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  History as HistoryIcon,
  Check,
} from 'lucide-react';
import {
  clock,
  dateKey,
  dayDate,
  durationText,
  elapsed,
  wholeSeconds,
  type DailyTask,
  type Snapshot,
} from '../../shared/model';
import { longDate } from '../format';
import { TaskIcon, EmptyState } from '../components/ui';

const time = (ms: number) =>
  new Date(ms).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

export default function HistoryPage({
  state,
  now,
  selected,
  select,
}: {
  state: Snapshot;
  now: number;
  selected: string;
  select: (s: string) => void;
}) {
  const [month, setMonth] = useState(() => {
    const d = dayDate(selected);
    d.setDate(1);
    return d;
  });
  const [expanded, setExpanded] = useState('');
  // Whole seconds everywhere, so a row never reads "0 giây" while still drawing a bar.
  const spent = (t: DailyTask) => wholeSeconds(elapsed(t, state, now));
  // The day's plan (tasks not taken out) and anything that recorded time, worked ones first.
  const tasks = state.tasks
    .filter((t) => t.date === selected && (!t.removed || t.sessionCount > 0 || t.adjustmentId))
    .sort((a, b) => Number(spent(b) > 0) - Number(spent(a) > 0) || a.position - b.position);
  const total = tasks.reduce((s, t) => s + spent(t), 0);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const offset = (month.getDay() + 6) % 7;
  // Time per day, for the calendar's shading (relative to the busiest day of the month).
  const perDay = new Map<string, number>();
  for (const t of state.tasks) perDay.set(t.date, (perDay.get(t.date) || 0) + spent(t));
  const monthKey = dateKey(month).slice(0, 7);
  const peak = Math.max(
    1,
    ...[...perDay].filter(([d]) => d.startsWith(monthKey)).map(([, v]) => v),
  );
  function go(date: Date) {
    select(dateKey(date));
    setExpanded('');
    if (date.getMonth() !== month.getMonth() || date.getFullYear() !== month.getFullYear())
      setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  }
  function step(delta: number) {
    const d = dayDate(selected);
    d.setDate(d.getDate() + delta);
    go(d);
  }
  return (
    <div className="history-layout">
      <section className="panel calendar-panel">
        <div className="calendar-header">
          <button
            className="icon-button"
            aria-label="Tháng trước"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
          >
            <ChevronLeft size={16} />
          </button>
          <strong>
            Tháng {month.getMonth() + 1}, {month.getFullYear()}
          </strong>
          <button
            className="icon-button"
            aria-label="Tháng sau"
            disabled={dateKey(new Date(month.getFullYear(), month.getMonth() + 1, 1)) > state.today}
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
          >
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="calendar-week">
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="calendar-grid">
          {Array.from({ length: offset }, (_, i) => (
            <span key={`empty-${i}`} />
          ))}
          {Array.from({ length: days }, (_, i) => {
            const date = dateKey(new Date(month.getFullYear(), month.getMonth(), i + 1));
            const value = perDay.get(date) || 0;
            const level = value ? Math.min(4, Math.ceil((value / peak) * 4)) : 0;
            return (
              <button
                className={`${date === selected ? 'selected' : ''} ${date === state.today ? 'is-today' : ''}`}
                data-level={level}
                disabled={date > state.today}
                onClick={() => go(dayDate(date))}
                key={date}
                title={value ? durationText(value) : undefined}
                aria-label={`Ngày ${i + 1} tháng ${month.getMonth() + 1}${value ? `, ${durationText(value)}` : ''}`}
                aria-pressed={date === selected}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <div className="calendar-footer">
          <span className="calendar-legend" aria-hidden="true">
            Ít
            {[1, 2, 3, 4].map((l) => (
              <i key={l} data-level={l} />
            ))}
            Nhiều
          </span>
          <button
            className="text-button"
            disabled={selected === state.today && monthKey === state.today.slice(0, 7)}
            onClick={() => go(dayDate(state.today))}
          >
            Về hôm nay
          </button>
        </div>
      </section>
      <section className="panel history-details">
        <div className="history-detail-heading">
          <button className="icon-button" aria-label="Ngày trước" onClick={() => step(-1)}>
            <ChevronLeft size={16} />
          </button>
          <h2>{longDate(selected)}</h2>
          <button
            className="icon-button"
            aria-label="Ngày sau"
            disabled={selected >= state.today}
            onClick={() => step(1)}
          >
            <ChevronRight size={16} />
          </button>
          {tasks.length > 0 && (
            <p className="history-total">
              Tổng <strong className="num">{durationText(total)}</strong>
            </p>
          )}
        </div>
        {!tasks.length ? (
          <EmptyState icon={<HistoryIcon size={26} />} title="Ngày này chưa có dữ liệu" />
        ) : (
          <div className="history-task-list">
            <div className="history-column-headings">
              <span>Công việc</span>
              <span>Đã làm</span>
              <span>Dự kiến</span>
            </div>
            {tasks.map((t) => {
              const value = spent(t);
              const plan = t.duration * 60000;
              return (
                <div key={t.id} className={`history-task ${value ? '' : 'idle'}`}>
                  <button
                    className="history-task-summary"
                    aria-expanded={expanded === t.id}
                    onClick={() => setExpanded(expanded === t.id ? '' : t.id)}
                  >
                    <TaskIcon task={t} small />
                    <div className="history-task-main">
                      <strong>
                        <span title={t.name}>{t.name}</span>
                        {t.completed && (
                          <span className="done-mark" title="Đã hoàn thành">
                            <Check size={11} strokeWidth={3} />
                          </span>
                        )}
                      </strong>
                      <div className="task-progress">
                        <span
                          style={{
                            width: `${plan ? Math.min(100, (value / plan) * 100) : value ? 100 : 0}%`,
                            background: t.color,
                          }}
                        />
                      </div>
                    </div>
                    <span className="history-time actual num">
                      {value ? durationText(value) : 'Chưa làm'}
                    </span>
                    <span className="history-time planned num">
                      {plan ? durationText(plan) : 'Linh hoạt'}
                    </span>
                    <ChevronDown className={expanded === t.id ? 'rotated' : ''} size={15} />
                  </button>
                  {expanded === t.id && (
                    <div className="session-list">
                      {state.sessions
                        .filter(
                          (s) =>
                            s.taskId === t.id &&
                            (s.endedAt > s.startedAt || state.active?.sessionId === s.id),
                        )
                        .map((s, i) => {
                          const live = state.active?.sessionId === s.id;
                          return (
                            <div key={s.id}>
                              <span>Phiên {i + 1}</span>
                              <span className="num">
                                {time(s.startedAt)} – {live ? 'đang chạy' : time(s.endedAt)}
                              </span>
                              <strong className="num">
                                {durationText(
                                  s.endedAt -
                                    s.startedAt +
                                    (live ? Math.max(0, now - state.active!.since) : 0),
                                )}
                              </strong>
                            </div>
                          );
                        })}
                      {state.adjustments
                        .filter((adjustment) => adjustment.taskId === t.id)
                        .map((adjustment) => (
                          <div key={adjustment.id} className="history-adjustment">
                            <span>Điều chỉnh thủ công</span>
                            <span className="num">{time(adjustment.createdAt)}</span>
                            <strong className="num">
                              {adjustment.delta > 0 ? '+' : '−'}
                              {clock(Math.abs(adjustment.delta))}
                            </strong>
                          </div>
                        ))}
                      {!t.sessionCount && !value && !t.adjustmentId && <p>Chưa có phiên nào.</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
