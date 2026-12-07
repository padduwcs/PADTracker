import { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import {
  CalendarDays,
  Library,
  History as HistoryIcon,
  ChartNoAxesColumnIncreasing,
  Settings as SettingsIcon,
  Plus,
  X,
  Minus,
  Maximize2,
  Download,
  ChevronDown,
  Check,
} from 'lucide-react';
import { dateKey, type Snapshot, type Command } from '../shared/model';
import type { Editor } from './types';
import Otter from './Otter';
import Today from './pages/Today';
import LibraryPage from './pages/LibraryPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';
import TaskEditor from './components/TaskEditor';
import Pet from './components/Pet';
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
  library: Library,
  history: HistoryIcon,
  stats: ChartNoAxesColumnIncreasing,
  settings: SettingsIcon,
};

export default function App() {
  const [state, setState] = useState<Snapshot | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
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
  const petMode = new URLSearchParams(location.search).has('pet');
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
    document.body.classList.toggle('pet-mode', petMode);
    document.documentElement.classList.toggle('pet-mode', petMode);
  }, [state?.settings.theme, petMode]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4500);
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
        setToast(
          action === 'restore'
            ? 'Đã khôi phục dữ liệu.'
            : action === 'backup'
              ? 'Đã lưu bản sao lưu.'
              : 'Đã xuất lịch sử CSV.',
        );
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  if (!state)
    return (
      <div className="loading-screen">
        <div className="brand-mark">P</div>
        <h2>PADTracker</h2>
        <p>{error || 'Chuẩn bị một ngày thật nhẹ nhàng…'}</p>
      </div>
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
          <div className="brand-mark">P</div>
          <div>
            <strong>PADTracker</strong>
            <span>
              Personal Activity
              <br />& Duration Tracker
            </span>
          </div>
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
              <Maximize2 size={12} />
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
                <>
                  <button
                    className="date-pill"
                    onClick={() => {
                      setHistoryDay(state.today);
                      setPage('history');
                    }}
                  >
                    <CalendarDays size={16} />
                    {new Date(state.today + 'T00:00:00').toLocaleDateString('vi-VN', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'short',
                    })}
                    <ChevronDown size={14} />
                  </button>
                  <button
                    className="primary-button header-add"
                    aria-label="Thêm công việc"
                    title="Thêm công việc"
                    onClick={() => setEditor({ scope: 'daily' })}
                  >
                    <Plus size={18} />
                  </button>
                </>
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
              notify={setToast}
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
              setToast(editor.task ? 'Đã cập nhật công việc.' : 'Đã thêm công việc.');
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
          {toast}
          <button className="icon-button" aria-label="Đóng thông báo" onClick={() => setToast('')}>
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
