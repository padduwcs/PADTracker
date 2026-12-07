import { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ArrowUp, ArrowDown } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { dateKey, dayDate, durationText, type Snapshot } from '../../shared/model';
import { previousRange, rangeFor, statistics } from '../../shared/stats';
import { Select, TaskIcon } from '../components/ui';

export default function StatsPage({
  state,
  now,
  initialLibrary,
  clearInitial,
}: {
  state: Snapshot;
  now: number;
  initialLibrary: string;
  clearInitial: () => void;
}) {
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'all'>('week');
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
  // Days with nothing recorded keep a short grey bar, so the week still reads as a week.
  const peak = Math.max(0, ...data.bars.map((b) => b.value));
  const bars = data.bars.map((b) => ({
    ...b,
    rest: b.value ? 0 : peak ? peak * 0.14 : 1,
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
      <div className="stats-toolbar">
        <div className="segmented">
          {(
            [
              ['day', 'Ngày'],
              ['week', 'Tuần'],
              ['month', 'Tháng'],
              ['all', 'Tất cả'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              className={period === key ? 'active' : ''}
              aria-pressed={period === key}
              onClick={() => setPeriod(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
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
          <span>
            {dayDate(range.start).toLocaleDateString('vi-VN')}
            {range.start !== range.end && ` – ${dayDate(range.end).toLocaleDateString('vi-VN')}`}
          </span>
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
          <strong className="stats-total">{durationText(data.total)}</strong>
          <p className="stats-sub">
            {data.sessionCount} phiên · {data.completed} việc hoàn thành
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
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#8cc4bd" />
                    <stop offset="1" stopColor="#347f7a" />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--muted)', fontSize: 10 }}
                />
                <Tooltip
                  cursor={{ fill: 'transparent' }}
                  content={({ active, payload, label }) =>
                    active && payload?.length ? (
                      <div className="chart-tooltip">
                        <span>{label}</span>
                        <strong>{durationText(Number(payload[0].payload.value))}</strong>
                      </div>
                    ) : null
                  }
                />
                <Bar
                  dataKey="value"
                  stackId="day"
                  fill="url(#barGradient)"
                  radius={[6, 6, 3, 3]}
                  maxBarSize={38}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="rest"
                  stackId="day"
                  fill="var(--track)"
                  radius={[6, 6, 3, 3]}
                  maxBarSize={38}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {!data.total && <p className="chart-no-data">Chưa có thời gian được ghi nhận.</p>}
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
                        <stop offset="0" stopColor={g.color} stopOpacity=".8" />
                        <stop offset="1" stopColor={g.color} />
                      </linearGradient>
                    ))}
                  </defs>
                  <Pie
                    data={data.total ? data.groups : [{ value: 1 }]}
                    dataKey="value"
                    innerRadius="69%"
                    outerRadius="91%"
                    stroke="var(--panel)"
                    strokeWidth={data.groups.length > 1 ? 1.3 : 0}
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
                <strong>
                  {data.total < 60000
                    ? Math.floor(data.total / 1000)
                    : `${Math.floor(data.total / 3600000)}h`}
                </strong>
                <span>
                  {data.total < 60000 ? 'giây' : `${Math.floor(data.total / 60000) % 60}m`}
                </span>
              </div>
            </div>
            <div className="chart-legend">
              {data.groups.length ? (
                data.groups.map((g) => (
                  <div key={g.id}>
                    <i style={{ background: g.color }} />
                    <span>{g.name}</span>
                    <strong>{Math.round((g.value / data.total) * 100)}%</strong>
                  </div>
                ))
              ) : (
                <span className="legend-empty">Chưa có dữ liệu</span>
              )}
            </div>
          </div>
        </section>
      </div>
      <section className="stats-table">
        <h2>Theo công việc</h2>
        {data.groups.length ? (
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
                    <TaskIcon task={g} small />
                    {g.name}
                  </td>
                  <td>{durationText(g.value)}</td>
                  <td>{g.sessions}</td>
                  <td>{g.completed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="small-empty">Chưa có dữ liệu.</p>
        )}
      </section>
    </div>
  );
}
