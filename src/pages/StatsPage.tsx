import { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { dateKey, dayDate, durationText, type Snapshot } from '../../shared/model';
import { rangeFor, statistics } from '../../shared/stats';
import { TaskIcon } from '../components/ui';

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
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'all' | 'custom'>('week');
  const [anchor, setAnchor] = useState(state.today);
  const [start, setStart] = useState(state.today);
  const [end, setEnd] = useState(state.today);
  const [library, setLibrary] = useState(initialLibrary);
  useEffect(() => {
    clearInitial();
  }, []);
  const range = period === 'custom' ? { start, end } : rangeFor(period, anchor, state);
  const data = useMemo(
    () => statistics(state, range, now, library),
    [state, range.start, range.end, now, library],
  );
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
              onClick={() => setPeriod(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="stats-range">
        <button
          className="icon-button"
          disabled={period === 'all' || period === 'custom'}
          aria-label="Khoảng trước"
          onClick={() => move(-1)}
        >
          <ChevronLeft size={15} />
        </button>
        <span>
          {dayDate(range.start).toLocaleDateString('vi-VN')}
          {range.start !== range.end && ` — ${dayDate(range.end).toLocaleDateString('vi-VN')}`}
        </span>
        <button
          className="icon-button"
          aria-label="Khoảng sau"
          disabled={period === 'all' || period === 'custom' || range.end >= state.today}
          onClick={() => move(1)}
        >
          <ChevronRight size={15} />
        </button>
      </div>
      <div className="stats-charts">
        <section className="panel chart-panel total-chart">
          <div className="chart-heading">
            <h2>Tổng thời gian</h2>
          </div>
          <strong className="stats-total">{durationText(data.total)}</strong>
          <div className="bar-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.bars} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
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
                  contentStyle={{
                    background: 'var(--panel)',
                    border: '1px solid var(--line)',
                    borderRadius: 10,
                  }}
                  formatter={(v) => [durationText(Number(v)), 'Thời gian']}
                />
                <Bar
                  dataKey="value"
                  fill="url(#barGradient)"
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
                    strokeWidth={1.3}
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
      <div className="stats-bottom">
        <span>
          {data.sessionCount} phiên · {data.completed} công việc hoàn thành
        </span>
        <details className="stats-options">
          <summary>
            <SlidersHorizontal size={13} />
            Bộ lọc
          </summary>
          <div>
            <select
              aria-label="Lọc thống kê theo công việc"
              value={library}
              onChange={(e) => setLibrary(e.target.value)}
            >
              <option value="">Tất cả công việc</option>
              {state.library.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
              <option value="standalone">Công việc riêng trong ngày</option>
            </select>
            <label>
              <input
                type="checkbox"
                checked={period === 'custom'}
                onChange={(e) => setPeriod(e.target.checked ? 'custom' : 'week')}
              />
              Khoảng tùy chọn
            </label>
            {period === 'custom' && (
              <div className="custom-range">
                <input
                  aria-label="Ngày bắt đầu"
                  type="date"
                  value={start}
                  max={end}
                  onChange={(e) => e.target.value && setStart(e.target.value)}
                />
                <input
                  aria-label="Ngày kết thúc"
                  type="date"
                  value={end}
                  min={start}
                  max={state.today}
                  onChange={(e) => e.target.value && setEnd(e.target.value)}
                />
              </div>
            )}
          </div>
        </details>
      </div>
      <details className="stats-table">
        <summary>
          Chi tiết công việc
          <ChevronDown size={14} />
        </summary>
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
      </details>
    </div>
  );
}
