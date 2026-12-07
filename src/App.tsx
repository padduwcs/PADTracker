import { useEffect, useState, useCallback, lazy, Suspense } from 'react';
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
  ChevronRight,
  Check,
} from 'lucide-react';
import { dateKey, dayDate, type Snapshot, type Command } from '../shared/model';
import type { Editor } from './types';
import Otter from './Otter';
import Today from './pages/Today';
import LibraryPage from './pages/LibraryPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';
import TaskEditor from './components/TaskEditor';
import Pet from './components/Pet';
import QuickPanel from './components/QuickPanel';
import { Dialog } from './components/ui';
const StatsPage = lazy(() => import('./pages/StatsPage'));

type Page = 'today' | 'library' | 'history' | 'stats' | 'settings';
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

export default function App() {
  const [state, setState] = useState<Snapshot | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const [now, setNow] = useState(Date.now());
  const [page, setPage] = useState<Page>('today');
  const [statsLibrary, setStatsLibrary] = useState('');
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
    document.body.classList.toggle('pet-mode', floating);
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
      <QuickPanel state={state} now={now} run={run} error={error} dismiss={() => setError('')} />
    );
  if (petMode)
    return <Pet state={state} now={now} run={run} error={error} dismiss={() => setError('')} />;
  const todayTasks = state.tasks
    .filter((t) => t.date === state.today && !t.removed)
    .sort((a, b) => a.position - b.position);
  const HeadingIcon = icons[page];
  return (
    <div className={`app-shell page-${page}`}>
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
                className={`nav-item ${page === key ? 'selected' : ''}`}
              >
                <Icon size={19} />
                <span>{titles[key]}</span>
                {key === 'today' && state.active && <i className="live-dot" />}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <Otter working={!!state.active} />
        </div>
      </aside>
      <div className="main-shell">
        <div className="titlebar">
          <span />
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
              onClick={() => window.pad.window('close')}
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <main>
          <header className="page-header">
            <div>
              <h1>
                <HeadingIcon />
                {titles[page]}
              </h1>
            </div>
            <div className="header-right">
              {page === 'today' ? (
                <div className="date-nav">
                  <button
                    className="icon-button"
                    aria-label="Xem ngày hôm qua"
                    title="Xem ngày hôm qua"
                    onClick={() => {
                      const d = dayDate(state.today);
                      d.setDate(d.getDate() - 1);
                      setHistoryDay(dateKey(d));
                      setPage('history');
                    }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    className="date-pill"
                    title="Mở lịch sử"
                    onClick={() => {
                      setHistoryDay(state.today);
                      setPage('history');
                    }}
                  >
                    {dayDate(state.today).toLocaleDateString('vi-VN', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'short',
                    })}
                  </button>
                  <button className="icon-button" aria-label="Ngày sau" disabled>
                    <ChevronRight size={16} />
                  </button>
                </div>
              ) : page === 'library' ? (
                <button
                  className="primary-button header-add"
                  aria-label="Tạo công việc"
                  title="Tạo công việc"
                  onClick={() => setEditor({ scope: 'library' })}
                >
                  <Plus size={18} />
                </button>
              ) : page === 'history' ? (
                <button
                  className="soft-button"
                  disabled={busy}
                  onClick={() => fileAction('exportCsv')}
                >
                  <Download size={16} />
                  Xuất lịch sử
                </button>
              ) : null}
            </div>
          </header>
          {page === 'today' && (
            <Today
              state={state}
              now={now}
              tasks={todayTasks}
              run={run}
              edit={setEditor}
              confirm={setConfirm}
            />
          )}
          {page === 'library' && (
            <LibraryPage
              state={state}
              run={run}
              edit={setEditor}
              confirm={setConfirm}
              notify={(text, undo) => setToast({ text, undo })}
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
                initialLibrary={statsLibrary}
                clearInitial={() => setStatsLibrary('')}
              />
            </Suspense>
          )}
          {page === 'settings' && (
            <SettingsPage state={state} run={run} busy={busy} fileAction={fileAction} />
          )}
        </main>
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
        <Dialog title={confirm.title} close={() => setConfirm(null)}>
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
      {error && (
        <div className="error-toast" role="alert">
          <span>{error}</span>
          <button className="icon-button" aria-label="Đóng thông báo" onClick={() => setError('')}>
            <X size={17} />
          </button>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast.text}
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
          <button
            className="icon-button"
            aria-label="Đóng thông báo"
            onClick={() => setToast(null)}
          >
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
