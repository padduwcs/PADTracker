import { useEffect, useState, useCallback, lazy, Suspense, type ReactNode } from 'react';
import {
  CalendarDays,
  BriefcaseBusiness,
  History as HistoryIcon,
  ChartNoAxesColumnIncreasing,
  Settings as SettingsIcon,
  Plus,
  X,
  Minus,
  Square,
  Download,
  ChevronLeft,
  Check,
  Search,
} from 'lucide-react';
import { dateKey, dayDate, type Snapshot, type Command } from '../shared/model';
import type { Editor, Notify } from './types';
import Otter from './Otter';
import Today from './pages/Today';
import LibraryPage from './pages/LibraryPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';
import TaskEditor from './components/TaskEditor';
import Pet from './components/Pet';
import QuickPanel from './components/QuickPanel';
import { TaskAlarmAudio, TaskAlarmNotice } from './components/TaskAlarm';
import { Dialog } from './components/ui';
import { mac } from './platform';
const StatsPage = lazy(() => import('./pages/StatsPage'));

type Page = 'today' | 'library' | 'history' | 'stats' | 'settings';
export type Period = 'day' | 'week' | 'month' | 'all';
const titles = {
  today: 'Hôm nay',
  library: 'Kho công việc',
  history: 'Lịch sử',
  stats: 'Thống kê',
  settings: 'Cài đặt',
};
const icons = {
  today: CalendarDays,
  library: BriefcaseBusiness,
  history: HistoryIcon,
  stats: ChartNoAxesColumnIncreasing,
  settings: SettingsIcon,
};
const periods: [Period, string][] = [
  ['day', 'Ngày'],
  ['week', 'Tuần'],
  ['month', 'Tháng'],
  ['all', 'Tất cả'],
];

export default function App() {
  const [state, setState] = useState<Snapshot | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const [now, setNow] = useState(Date.now());
  const [page, setPage] = useState<Page>('today');
  const [statsLibrary, setStatsLibrary] = useState('');
  const [period, setPeriod] = useState<Period>('week');
  const [search, setSearch] = useState('');
  const [historyDay, setHistoryDay] = useState(dateKey());
  const [editor, setEditor] = useState<Editor | null>(null);
  const [confirm, setConfirm] = useState<{
    title: string;
    detail: string;
    action: () => Promise<unknown>;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const params = new URLSearchParams(location.search);
  const petMode = params.has('pet');
  const flyoutMode = params.has('flyout');
  // Pet and flyout are small transparent windows floating over the desktop.
  const floating = petMode || flyoutMode;
  useEffect(() => {
    if (!window.pad) {
      setError('Hãy mở PADTracker bằng ứng dụng desktop (npm run dev hoặc npm start).');
      return;
    }
    let alive = true;
    const off = window.pad.onState((s) => {
      if (alive) setState(s);
    });
    window.pad
      .getState()
      .then((s) => {
        if (alive) setState(s);
      })
      .catch((e) => setError(String(e)));
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      alive = false;
      off();
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = state?.settings.theme || 'light';
    document.documentElement.classList.toggle('pet-mode', floating);
  }, [state?.settings.theme, floating]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);
  const run = useCallback(async (command: Command) => {
    try {
      const s = await window.pad.command(command);
      setState(s);
      return s;
    } catch (e) {
      setError(String(e).replace(/^Error:.*?Error: /, ''));
      return null;
    }
  }, []);
  const notify: Notify = (text, undo) => setToast({ text, undo });
  const notice = toast && (
    <div className="toast" role="status">
      <Check size={16} />
      <span>{toast.text}</span>
      {toast.undo && (
        <button
          className="toast-undo"
          onClick={() => {
            toast.undo?.();
            setToast(null);
          }}
        >
          Hoàn tác
        </button>
      )}
      <button className="icon-button" aria-label="Đóng thông báo" onClick={() => setToast(null)}>
        <X size={14} />
      </button>
    </div>
  );
  async function fileAction(action: 'backup' | 'restore' | 'exportCsv') {
    setBusy(true);
    try {
      const result = await window.pad[action]();
      if (result)
        setToast({
          text:
            action === 'restore'
              ? 'Đã khôi phục dữ liệu'
              : action === 'backup'
                ? 'Đã lưu bản sao lưu'
                : 'Đã xuất lịch sử CSV',
        });
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  async function clearData() {
    setBusy(true);
    setError('');
    setToast(null);
    try {
      const copiesDeleted = await window.pad.clearData();
      setSearch('');
      setHistoryDay(dateKey());
      if (copiesDeleted) setToast({ text: 'Đã xóa toàn bộ dữ liệu' });
      else setError('Đã xóa dữ liệu chính. Một số bản sao lưu tự động chưa xóa được.');
    } catch (e) {
      setError(String(e).replace(/^Error:.*?Error: /, ''));
    } finally {
      setBusy(false);
    }
  }
  if (!state)
    return (
      <div className="loading-screen">
        <img className="loading-tile" src="./brand/tile.png" alt="" />
        <h2>PADTracker</h2>
        <p>{error || 'Đang tải dữ liệu…'}</p>
      </div>
    );
  if (flyoutMode)
    return (
      <QuickPanel
        state={state}
        now={now}
        run={run}
        notify={notify}
        notice={notice}
        error={error}
        dismiss={() => setError('')}
      />
    );
  if (petMode)
    return (
      <Pet
        state={state}
        now={now}
        run={run}
        notify={notify}
        notice={notice}
        error={error}
        dismiss={() => setError('')}
      />
    );
  const todayTasks = state.tasks
    .filter((t) => t.date === state.today && !t.removed)
    .sort((a, b) => a.position - b.position);
  const HeadingIcon = icons[page];
  function openHistory(day: string) {
    setHistoryDay(day);
    setPage('history');
  }
  let actions: ReactNode = null;
  if (page === 'today') {
    const yesterday = dayDate(state.today);
    yesterday.setDate(yesterday.getDate() - 1);
    actions = (
      <div className="date-nav">
        <button
          className="icon-button"
          aria-label="Xem ngày hôm qua"
          title="Xem ngày hôm qua trong Lịch sử"
          onClick={() => openHistory(dateKey(yesterday))}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          className="chip-button date-pill"
          title="Mở Lịch sử"
          onClick={() => openHistory(state.today)}
        >
          {dayDate(state.today).toLocaleDateString('vi-VN', {
            weekday: 'long',
            day: 'numeric',
            month: 'numeric',
          })}
        </button>
      </div>
    );
  } else if (page === 'library')
    actions = (
      <>
        <label className="search-box">
          <Search size={15} />
          <input
            placeholder="Tìm công việc…"
            aria-label="Tìm công việc"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button aria-label="Xóa tìm kiếm" onClick={() => setSearch('')}>
              <X size={13} />
            </button>
          )}
        </label>
        <button
          className="round-button primary"
          aria-label="Tạo công việc"
          title="Tạo công việc mới"
          onClick={() => setEditor({ scope: 'library' })}
        >
          <Plus size={18} />
        </button>
      </>
    );
  else if (page === 'history')
    actions = (
      <button className="soft-button" disabled={busy} onClick={() => fileAction('exportCsv')}>
        <Download size={15} />
        Xuất CSV
      </button>
    );
  else if (page === 'stats')
    actions = (
      <div className="segmented" role="group" aria-label="Khoảng thời gian">
        {periods.map(([key, label]) => (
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
    );
  const header = (
    <header className="page-header">
      <h1>
        <HeadingIcon size={22} strokeWidth={1.9} />
        {titles[page]}
      </h1>
      <div className="header-actions">{actions}</div>
    </header>
  );
  return (
    <div className={`app-shell page-${page}`}>
      {state.alarm && state.settings.alarmSound && <TaskAlarmAudio />}
      <aside className="sidebar">
        <div className="brand">
          <img className="brand-tile" src="./brand/tile.png" alt="" draggable={false} />
          <img
            className="brand-word"
            src="./brand/wordmark.png"
            alt="PADTracker"
            draggable={false}
          />
        </div>
        <nav aria-label="Điều hướng chính">
          {(Object.keys(titles) as Page[]).map((key) => {
            const Icon = icons[key];
            return (
              <button
                key={key}
                onClick={() => setPage(key)}
                aria-current={page === key ? 'page' : undefined}
                className={`nav-item ${page === key ? 'selected' : ''}`}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{titles[key]}</span>
                {key === 'today' && state.active && (
                  <i className="live-dot" title="Đồng hồ đang chạy" />
                )}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <Otter />
        </div>
      </aside>
      <div className="main-shell">
        <div className="titlebar">
          <span />
          {/* macOS draws its own window buttons at the top of the sidebar. */}
          {!mac && (
            <div>
              <button aria-label="Thu nhỏ" onClick={() => window.pad.window('minimize')}>
                <Minus size={15} />
              </button>
              <button aria-label="Phóng to" onClick={() => window.pad.window('maximize')}>
                <Square size={11} />
              </button>
              <button
                className="window-close"
                aria-label="Đóng vào khay hệ thống"
                title="Ẩn xuống khay hệ thống (đồng hồ vẫn chạy)"
                onClick={() => window.pad.window('close')}
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>
        <main key={page}>
          {page === 'today' ? (
            <Today
              header={header}
              state={state}
              now={now}
              tasks={todayTasks}
              run={run}
              notify={notify}
              edit={setEditor}
              confirm={setConfirm}
            />
          ) : (
            <div className="page">
              {header}
              {page === 'library' && (
                <LibraryPage
                  state={state}
                  search={search}
                  run={run}
                  edit={setEditor}
                  confirm={setConfirm}
                  notify={notify}
                  onStats={(id) => {
                    setStatsLibrary(id);
                    setPage('stats');
                  }}
                />
              )}
              {page === 'history' && (
                <HistoryPage state={state} now={now} selected={historyDay} select={setHistoryDay} />
              )}
              {page === 'stats' && (
                <Suspense fallback={<div className="small-empty">Đang mở thống kê…</div>}>
                  <StatsPage
                    state={state}
                    now={now}
                    period={period}
                    initialLibrary={statsLibrary}
                    clearInitial={() => setStatsLibrary('')}
                  />
                </Suspense>
              )}
              {page === 'settings' && (
                <SettingsPage
                  state={state}
                  run={run}
                  busy={busy}
                  fileAction={fileAction}
                  clearData={clearData}
                />
              )}
            </div>
          )}
        </main>
        <div className="toast-layer">
          {state.alarm && <TaskAlarmNotice alarm={state.alarm} run={run} className="alarm-toast" />}
          {error && (
            <div className="error-toast" role="alert">
              <span>{error}</span>
              <button
                className="icon-button"
                aria-label="Đóng thông báo"
                onClick={() => setError('')}
              >
                <X size={16} />
              </button>
            </div>
          )}
          {notice}
        </div>
      </div>
      {editor && (
        <TaskEditor
          editor={editor}
          close={() => setEditor(null)}
          save={async (task) => {
            const command: Command =
              editor.scope === 'library'
                ? { type: 'library.save', id: editor.task?.id, task }
                : editor.task
                  ? { type: 'daily.edit', id: editor.task.id, task }
                  : { type: 'daily.add', task };
            const result = await run(command);
            if (result) {
              setEditor(null);
              setToast({ text: editor.task ? 'Đã lưu thay đổi' : 'Đã thêm công việc' });
            }
          }}
        />
      )}
      {confirm && (
        <Dialog title={confirm.title} close={() => setConfirm(null)} small>
          <p className="dialog-description">{confirm.detail}</p>
          <div className="dialog-actions">
            <button className="soft-button" onClick={() => setConfirm(null)}>
              Hủy
            </button>
            <button
              className="danger-button"
              onClick={async () => {
                await confirm.action();
                setConfirm(null);
              }}
            >
              Xác nhận
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
