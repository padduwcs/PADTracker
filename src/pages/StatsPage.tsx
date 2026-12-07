import { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Library,
  Target,
  ChartNoAxesColumnIncreasing,
  Coffee,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import { dateKey, dayDate, durationText, type Snapshot } from '../../shared/model';
import { rangeFor, statistics } from '../../shared/stats';
import { longDate } from '../format';
import { EmptyState } from '../components/ui';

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
  const [customStart, setCustomStart] = useState(state.today);
  const [customEnd, setCustomEnd] = useState(state.today);
  const [library, setLibrary] = useState(initialLibrary);
  useEffect(() => {
    clearInitial();
  }, []);
  const range =
    period === 'custom' ? { start: customStart, end: customEnd } : rangeFor(period, anchor, state);
  const data = useMemo(
    () => statistics(state, range, now, library),
    [state, range.start, range.end, now, library],
  );
  function move(dir: number) {
    const d = dayDate(anchor);
    if (period === 'month') {
      d.setDate(1);
      d.setMonth(d.getMonth() + dir);
    } else d.setDate(d.getDate() + dir * (period === 'week' ? 7 : 1));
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
              ['custom', 'Tùy chọn'],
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
        <select
          aria-label="Lọc thống kê theo công việc"
          value={library}
          onChange={(e) => setLibrary(e.target.value)}
        >
          <option value="">Tất cả công việc</option>
          {state.library.map((t) => (
            <option value={t.id} key={t.id}>
              {t.name}
              {t.archived ? ' (lưu trữ)' : ''}
            </option>
          ))}
          <option value="standalone">Công việc riêng trong ngày</option>
        </select>
      </div>
      <div className="stats-range">
        {period === 'custom' ? (
          <>
            <input
              aria-label="Ngày bắt đầu"
              type="date"
              max={customEnd}
              value={customStart}
              onChange={(e) => e.target.value && setCustomStart(e.target.value)}
            />
            <span>đến</span>
            <input
              aria-label="Ngày kết thúc"
              type="date"
              min={customStart}
              max={state.today}
              value={customEnd}
              onChange={(e) => e.target.value && setCustomEnd(e.target.value)}
            />
          </>
        ) : (
          <>
            <button
              className="icon-button"
              disabled={period === 'all'}
              aria-label="Khoảng trước"
              onClick={() => move(-1)}
            >
              <ChevronLeft size={17} />
            </button>
            <span>
              {range.start === range.end
                ? longDate(range.start)
                : `${dayDate(range.start).toLocaleDateString('vi-VN')} — ${dayDate(range.end).toLocaleDateString('vi-VN')}`}
            </span>
            <button
              className="icon-button"
              disabled={period === 'all' || range.end >= state.today}
              aria-label="Khoảng sau"
              onClick={() => move(1)}
            >
              <ChevronRight size={17} />
            </button>
          </>
        )}
      </div>
      <div className="stats-summary-grid">
        <div className="panel stat-summary">
          <span>
            <Clock3 size={17} />
            Tổng thời gian
          </span>
          <strong>{durationText(data.total)}</strong>
          <small>
            {data.total
              ? 'Mỗi phút đều là một chút tiến bộ.'
              : 'Bắt đầu một việc, thời gian sẽ hiện ở đây.'}
          </small>
        </div>
        <div className="panel stat-summary">
          <span>
            <Library size={17} />
            Công việc đã thực hiện
          </span>
          <strong>
            {data.taskCount}
            <small>công việc</small>
          </strong>
          <small>Trong khoảng thời gian đã chọn</small>
        </div>
        <div className="panel stat-summary">
          <span>
            <Target size={17} />
            Phiên tập trung
          </span>
          <strong>
            {data.sessionCount}
            <small>phiên</small>
          </strong>
          <small>{data.completed} công việc được đánh dấu hoàn thành</small>
        </div>
      </div>
      <div className="stats-charts">
        <section className="panel chart-panel">
          <div className="chart-heading">
            <h2>Nhịp hoạt động</h2>
            <span>
              Thời gian theo {data.bars.length && data.bars[0].date.length === 7 ? 'tháng' : 'ngày'}
            </span>
          </div>
          {data.total ? (
            <div className="bar-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.bars} margin={{ top: 20, right: 8, left: -12, bottom: 2 }}>
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#80b9b1" />
                      <stop offset="100%" stopColor="#327b78" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--line)" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    tick={{ fill: 'var(--muted)' }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    tickFormatter={(v) =>
                      data.bars.every((b) => b.value < 60000)
                        ? `${Math.round(v / 1000)}s`
                        : `${Math.round(v / 60000)}p`
                    }
                    tick={{ fill: 'var(--muted)' }}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--soft)' }}
                    contentStyle={{
                      background: 'var(--panel)',
                      border: '1px solid var(--line)',
                      borderRadius: 12,
                      color: 'var(--text)',
                    }}
                    formatter={(v) => [durationText(Number(v)), 'Thời gian']}
                  />
                  <Bar
                    dataKey="value"
                    fill="url(#barGradient)"
                    radius={[7, 7, 3, 3]}
                    maxBarSize={45}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={<ChartNoAxesColumnIncreasing size={29} />}
              title="Nhịp hoạt động của bạn"
              text="Biểu đồ sẽ xuất hiện khi bạn ghi nhận thời gian."
            />
          )}
        </section>
        <section className="panel chart-panel distribution-panel">
          <div className="chart-heading">
            <h2>Phân bổ thời gian</h2>
            <span>Những điều bạn dành thời gian</span>
          </div>
          {data.total ? (
            <div className="distribution-content">
              <div className="donut-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.groups}
                      dataKey="value"
                      innerRadius="70%"
                      outerRadius="93%"
                      stroke="var(--panel)"
                      strokeWidth={3}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {data.groups.map((g) => (
                        <Cell key={g.id} fill={g.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: 'var(--panel)',
                        border: '1px solid var(--line)',
                        borderRadius: 12,
                      }}
                      formatter={(v) => durationText(Number(v))}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center">
                  <strong>
                    {Math.floor(data.total / (data.total < 60000 ? 1000 : 3600000))}
                    <small>{data.total < 60000 ? 'giây' : 'giờ'}</small>
                  </strong>
                  <span>
                    {data.total < 60000
                      ? 'đã ghi nhận'
                      : `${Math.floor(data.total / 60000) % 60} phút`}
                  </span>
                </div>
              </div>
              <div className="chart-legend">
                {data.groups.map((g) => (
                  <div key={g.id}>
                    <i style={{ background: g.color }} />
                    <span>{g.name}</span>
                    <strong>{Math.round((g.value / data.total) * 100)}%</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<Coffee size={29} />}
              title="Thời gian cho những điều bạn thích"
              text="Chưa có phiên thực hiện trong khoảng này."
            />
          )}
        </section>
      </div>
      <section className="panel stats-table">
        <div className="chart-heading">
          <h2>Chi tiết công việc</h2>
          <span>{data.groups.length} công việc</span>
        </div>
        {data.groups.length ? (
          <table>
            <thead>
              <tr>
                <th>Công việc</th>
                <th>Thời gian</th>
                <th>Số phiên</th>
                <th>Đã hoàn thành</th>
                <th>Tỷ lệ</th>
              </tr>
            </thead>
            <tbody>
              {data.groups.map((g) => (
                <tr key={g.id}>
                  <td>
                    <span className="table-emoji">{g.icon}</span>
                    {g.name}
                  </td>
                  <td>{durationText(g.value)}</td>
                  <td>{g.sessions}</td>
                  <td>{g.completed}</td>
                  <td>
                    <div className="table-progress">
                      <span
                        style={{ width: `${(g.value / data.total) * 100}%`, background: g.color }}
                      />
                    </div>
                    <small>{Math.round((g.value / data.total) * 100)}%</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="small-empty">Chưa có dữ liệu cho khoảng thời gian này.</p>
        )}
      </section>
    </div>
  );
}
