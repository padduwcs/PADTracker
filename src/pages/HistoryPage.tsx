import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  History as HistoryIcon,
  Check,
  ShieldCheck,
} from 'lucide-react';
import { dateKey, dayDate, durationText, elapsed, type Snapshot } from '../../shared/model';
import { longDate } from '../format';
import { TaskIcon, EmptyState } from '../components/ui';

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
  const tasks = state.tasks.filter(
    (t) => t.date === selected && (t.elapsed > 0 || t.completed || state.active?.taskId === t.id),
  );
  const total = tasks.reduce((s, t) => s + elapsed(t, state, now), 0);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const offset = (month.getDay() + 6) % 7;
  const recorded = new Set(state.tasks.filter((t) => t.elapsed > 0).map((t) => t.date));
  function changeMonth(delta: number) {
    setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));
  }
  return (
    <div className="history-layout">
      <section className="panel calendar-panel">
        <div className="calendar-header">
          <button className="icon-button" aria-label="Tháng trước" onClick={() => changeMonth(-1)}>
            <ChevronLeft size={17} />
          </button>
          <strong>
            Tháng {month.getMonth() + 1}, {month.getFullYear()}
          </strong>
          <button className="icon-button" aria-label="Tháng sau" onClick={() => changeMonth(1)}>
            <ChevronRight size={17} />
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
            return (
              <button
                className={`${date === selected ? 'selected' : ''} ${date === state.today ? 'is-today' : ''}`}
                disabled={date > state.today}
                onClick={() => {
                  select(date);
                  setExpanded('');
                }}
                key={date}
                aria-label={`Xem ngày ${i + 1} tháng ${month.getMonth() + 1}`}
                aria-pressed={date === selected}
              >
                {i + 1}
                {recorded.has(date) && <i />}
              </button>
            );
          })}
        </div>
        <div className="calendar-legend">
          <span />
          Có thời gian được ghi nhận
        </div>
        <button
          className="soft-button today-calendar"
          onClick={() => {
            select(state.today);
            const d = dayDate(state.today);
            d.setDate(1);
            setMonth(d);
          }}
        >
          Về hôm nay
        </button>
        <div className="calendar-date-input">
          <label htmlFor="history-date">Đến một ngày cụ thể</label>
          <input
            id="history-date"
            type="date"
            value={selected}
            max={state.today}
            onChange={(e) => {
              if (!e.target.value) return;
              select(e.target.value);
              const d = dayDate(e.target.value);
              d.setDate(1);
              setMonth(d);
            }}
          />
        </div>
      </section>
      <section className="panel history-details">
        <div className="history-detail-heading">
          <div className="history-day-control">
            <button
              className="icon-button"
              aria-label="Ngày trước"
              onClick={() => {
                const d = dayDate(selected);
                d.setDate(d.getDate() - 1);
                select(dateKey(d));
                if (d.getMonth() !== month.getMonth())
                  setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
              }}
            >
              <ChevronLeft size={16} />
            </button>
            <div>
              <h2>{longDate(selected)}</h2>
              <span>
                {tasks.length} công việc · {tasks.reduce((s, t) => s + t.sessionCount, 0)} phiên
                thực hiện
              </span>
            </div>
            <button
              className="icon-button"
              aria-label="Ngày sau"
              disabled={selected >= state.today}
              onClick={() => {
                const d = dayDate(selected);
                d.setDate(d.getDate() + 1);
                select(dateKey(d));
                if (d.getMonth() !== month.getMonth())
                  setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
              }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="history-total">
            <span>Tổng thời gian</span>
            <strong>{durationText(total)}</strong>
          </div>
        </div>
        {!tasks.length ? (
          <EmptyState
            icon={<HistoryIcon size={29} />}
            title="Một khoảng trống cũng thật dễ chịu"
            text="Chưa có thời gian nào được ghi nhận trong ngày này."
          />
        ) : (
          <div className="history-task-list">
            {tasks.map((t) => (
              <div key={t.id} className="history-task">
                <button
                  className="history-task-summary"
                  onClick={() => setExpanded(expanded === t.id ? '' : t.id)}
                >
                  <TaskIcon task={t} small />
                  <div>
                    <strong>
                      {t.name}
                      {t.completed && <Check size={13} />}
                    </strong>
                    <div className="task-progress">
                      <span
                        style={{
                          width: `${total ? (elapsed(t, state, now) / total) * 100 : 0}%`,
                          background: t.color,
                        }}
                      />
                    </div>
                  </div>
                  <span>{durationText(elapsed(t, state, now))}</span>
                  <ChevronDown className={expanded === t.id ? 'rotated' : ''} size={16} />
                </button>
                {expanded === t.id && (
                  <div className="session-list">
                    <div className="session-label">CÁC PHIÊN THỰC HIỆN</div>
                    {state.sessions
                      .filter(
                        (s) =>
                          s.taskId === t.id &&
                          (s.endedAt > s.startedAt || state.active?.sessionId === s.id),
                      )
                      .map((s, i) => (
                        <div key={s.id}>
                          <span>Phiên {i + 1}</span>
                          <span>
                            {new Date(s.startedAt).toLocaleTimeString('vi-VN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            –{' '}
                            {state.active?.sessionId === s.id
                              ? 'Đang chạy'
                              : new Date(s.endedAt).toLocaleTimeString('vi-VN', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                          </span>
                          <strong>
                            {durationText(
                              s.endedAt -
                                s.startedAt +
                                (state.active?.sessionId === s.id
                                  ? Math.max(0, now - state.active.since)
                                  : 0),
                            )}
                          </strong>
                        </div>
                      ))}
                    {!t.sessionCount && <p>Chưa có phiên thời gian hoàn tất.</p>}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <div className="history-bottom">
          <ShieldCheck size={15} />
          <span>Ghi nhận thực tế, lưu an toàn trên máy của bạn.</span>
        </div>
      </section>
    </div>
  );
}
