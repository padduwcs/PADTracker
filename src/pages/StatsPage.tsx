import { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ArrowUp, ArrowDown } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import type { Period } from '../App';
import { dateKey, dayDate, durationText, type Snapshot } from '../../shared/model';
import { previousRange, rangeFor, statistics } from '../../shared/stats';
import { Select, TaskIcon } from '../components/ui';

const weekday = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
/** "7 – 13/12/2026", "1/12/2026", "28/11 – 4/12/2026". */
function rangeText(start: string, end: string) {
  const a = dayDate(start);
  const b = dayDate(end);
  const full = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  if (start === end) return full(a);
  if (a.getFullYear() !== b.getFullYear()) return `${full(a)} – ${full(b)}`;
  if (a.getMonth() !== b.getMonth()) return `${a.getDate()}/${a.getMonth() + 1} – ${full(b)}`;
  return `${a.getDate()} – ${full(b)}`;
}

export default function StatsPage({
  state,
  now,
  period,
  initialLibrary,
  clearInitial,
}: {
  state: Snapshot;
  now: number;
  period: Period;
  initialLibrary: string;
  clearInitial: () => void;
}) {
  const [anchor, setAnchor] = useState(state.today);
  const [library, setLibrary] = useState(initialLibrary);
  useEffect(() => {
    clearInitial();
  }, []);
  const range = rangeFor(period, anchor, state);
  const data = useMemo(
    () => statistics(state, range, now, library),
    [state, range.start, range.end, now, library],
  );
  const previous = useMemo(() => {
    if (period === 'all') return null;
    let prev = previousRange(range);
    if (period === 'month') {
      const d = dayDate(range.start);
      d.setMonth(d.getMonth() - 1);
      prev = rangeFor('month', dateKey(d), state);
    }
    return statistics(state, prev, now, library).total;
  }, [state, range.start, range.end, now, library, period]);
  const periodName = {
    day: 'hôm trước',
    week: 'tuần trước',
    month: 'tháng trước',
    all: '',
  }[period];
  const change =
    previous === null || (!previous && !data.total)
      ? null
      : previous
        ? Math.round(((data.total - previous) / previous) * 100)
        : null;
  // A single day shows the week leading up to it, with that day picked out.
  const barSource = useMemo(() => {
    if (period !== 'day') return data.bars;
    const start = dayDate(anchor);
    start.setDate(start.getDate() - 6);
    return statistics(state, { start: dateKey(start), end: anchor }, now, library).bars;
  }, [period, data, state, anchor, now, library]);
  const focus = period === 'day' ? anchor : state.today;
  const totalHours = Math.floor(data.total / 3600000);
  const totalMinutes = Math.floor(data.total / 60000) % 60;
  // Days with nothing recorded keep a short grey bar, so the week still reads as a week.
  const peak = Math.max(0, ...barSource.map((b) => b.value));
  const bars = barSource.map((b) => ({
    ...b,
    label:
      period === 'day' || period === 'week'
        ? weekday[dayDate(b.date).getDay()]
        : period === 'month'
          ? String(dayDate(b.date).getDate())
          : b.label,
    full:
      b.date.length === 10
        ? dayDate(b.date).toLocaleDateString('vi-VN', {
            weekday: 'long',
            day: 'numeric',
            month: 'numeric',
          })
        : b.label,
    rest: b.value ? 0 : peak ? peak * 0.12 : 1,
  }));
  function move(direction: number) {
    const d = dayDate(anchor);
    if (period === 'month') {
      d.setDate(1);
      d.setMonth(d.getMonth() + direction);
    } else d.setDate(d.getDate() + direction * (period === 'week' ? 7 : 1));
    setAnchor(dateKey(d));
  }
  return (
    <div className="stats-page">
      <div className="stats-filters">
        <div className="stats-range">
          <button
            className="icon-button"
            disabled={period === 'all'}
            aria-label="Khoảng trước"
            onClick={() => move(-1)}
          >
            <ChevronLeft size={15} />
          </button>
          <span className="num">{rangeText(range.start, range.end)}</span>
          <button
            className="icon-button"
            aria-label="Khoảng sau"
            disabled={period === 'all' || range.end >= state.today}
            onClick={() => move(1)}
          >
            <ChevronRight size={15} />
          </button>
        </div>
        <Select
          label="Lọc thống kê theo công việc"
          value={library}
          options={[
            { value: '', label: 'Tất cả công việc' },
            ...state.library.map((t) => ({ value: t.id, label: t.name })),
            { value: 'standalone', label: 'Việc riêng trong ngày' },
          ]}
          onChange={setLibrary}
        />
      </div>
      <div className="stats-charts">
        <section className="panel chart-panel total-chart">
          <div className="chart-heading">
            <h2>Tổng thời gian</h2>
          </div>
          <strong className="stats-total num">{durationText(data.total)}</strong>
          <p className="stats-sub">
            {change !== null && (
              <span className={`stats-change ${change < 0 ? 'down' : 'up'}`}>
                {change < 0 ? <ArrowDown size={11} /> : <ArrowUp size={11} />}
                {Math.abs(change)}% so với {periodName}
              </span>
            )}
          </p>
          <div className="bar-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bars} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0.75">
                    <stop offset="0" stopColor="#aaded4" />
                    <stop offset=".35" stopColor="#6aa69e" />
                    <stop offset="1" stopColor="#30716d" />
                  </linearGradient>
                  <linearGradient id="barFocus" x1="0" y1="0" x2="1" y2="0.75">
                    <stop offset="0" stopColor="#ffcead" />
                    <stop offset=".35" stopColor="#f8ad80" />
                    <stop offset="1" stopColor="#cd774f" />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                  tick={{ fill: 'var(--muted)', fontSize: 11, fontFamily: 'inherit' }}
                />
                <Tooltip
                  cursor={{ fill: 'transparent' }}
                  content={({ active, payload, label }) =>
                    active && payload?.length ? (
                      <div className="chart-tooltip">
                        <span>{String(payload[0].payload.full ?? label)}</span>
                        <strong>{durationText(Number(payload[0].payload.value))}</strong>
                      </div>
                    ) : null
                  }
                />
                <Bar
                  dataKey="value"
                  stackId="day"
                  radius={[7, 7, 3, 3]}
                  maxBarSize={34}
                  isAnimationActive={false}
                >
                  {bars.map((b) => (
                    <Cell
                      key={b.date}
                      fill={b.date === focus ? 'url(#barFocus)' : 'url(#barGradient)'}
                    />
                  ))}
                </Bar>
                <Bar
                  dataKey="rest"
                  stackId="day"
                  fill="var(--track)"
                  radius={[7, 7, 3, 3]}
                  maxBarSize={34}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="panel chart-panel distribution-panel">
          <div className="chart-heading">
            <h2>Phân bổ thời gian</h2>
          </div>
          <div className="distribution-content">
            <div className="donut-chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <defs>
                    {data.groups.map((g, i) => (
                      <linearGradient id={`pie-${i}`} key={g.id} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor={`color-mix(in srgb, ${g.color}, white 30%)`} />
                        <stop offset=".46" stopColor={g.color} />
                        <stop
                          offset="1"
                          stopColor={`color-mix(in srgb, ${g.color}, #172e30 26%)`}
                        />
                      </linearGradient>
                    ))}
                  </defs>
                  <Pie
                    data={data.total ? data.groups : [{ value: 1 }]}
                    dataKey="value"
                    innerRadius="64%"
                    outerRadius="91%"
                    stroke="var(--panel)"
                    strokeWidth={data.groups.length > 1 ? 2 : 0}
                    cornerRadius={4}
                    paddingAngle={data.groups.length > 1 ? 1 : 0}
                    isAnimationActive={false}
                  >
                    {data.total ? (
                      data.groups.map((g, i) => <Cell key={g.id} fill={`url(#pie-${i})`} />)
                    ) : (
                      <Cell fill="var(--track)" />
                    )}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: 'var(--panel)',
                      border: '1px solid var(--line)',
                      borderRadius: 10,
                    }}
                    formatter={(v) => durationText(Number(v))}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <strong className="num">
                  {totalHours
                    ? `${totalHours} giờ`
                    : totalMinutes
                      ? `${totalMinutes} phút`
                      : `${Math.floor(data.total / 1000)} giây`}
                </strong>
                {!!totalHours && !!totalMinutes && <span className="num">{totalMinutes} phút</span>}
              </div>
            </div>
            <div className="chart-legend">
              {data.groups.length ? (
                data.groups.map((g) => (
                  <div key={g.id}>
                    <i style={{ background: g.color }} />
                    <span title={g.name}>{g.name}</span>
                    <strong className="num">{Math.round((g.value / data.total) * 100)}%</strong>
                  </div>
                ))
              ) : (
                <span className="legend-empty">Chưa có dữ liệu</span>
              )}
            </div>
          </div>
        </section>
      </div>
      {data.groups.length > 0 && (
        <section className="panel stats-table">
          <h2>Theo công việc</h2>
          <table>
            <thead>
              <tr>
                <th>Công việc</th>
                <th>Thời gian</th>
                <th>Số phiên</th>
                <th>Hoàn thành</th>
              </tr>
            </thead>
            <tbody>
              {data.groups.map((g) => (
                <tr key={g.id}>
                  <td>
                    <span className="table-task">
                      <TaskIcon task={g} small />
                      {g.name}
                    </span>
                  </td>
                  <td className="num">{durationText(g.value)}</td>
                  <td className="num">{g.sessions}</td>
                  <td className="num">{g.completed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
