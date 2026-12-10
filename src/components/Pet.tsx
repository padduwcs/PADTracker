import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ExternalLink, Minus, Plus, Sparkles, TriangleAlert, X } from 'lucide-react';
import {
  PET_SCALE_MAX,
  PET_SCALE_MIN,
  PET_SCALE_STEP,
  type PetAlarmSide,
  type Snapshot,
} from '../../shared/model';
import { dailyPlan, planWarnings } from '../../shared/dailyPlan';
import type { Notify, Run } from '../types';
import PetArt from './PetArt';
import { CurrentTask, QuickList, quickTasks } from './QuickPanel';
import { TaskAlarmNotice } from './TaskAlarm';
import { usePetMotion } from './usePetMotion';

/** Pointer travel in px needed to start dragging. */
const DRAG_THRESHOLD = 4;

export default function Pet({
  state,
  now,
  run,
  notify,
  notice,
  error,
  dismiss,
}: {
  state: Snapshot;
  now: number;
  run: Run;
  notify: Notify;
  notice: ReactNode;
  error: string;
  dismiss: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [alarmSide, setAlarmSide] = useState<PetAlarmSide>(null);
  const [dragging, setDragging] = useState(false);
  const petButton = useRef<HTMLButtonElement>(null);
  const press = useRef<{ x: number; y: number; dragging: boolean } | null>(null);
  const ignoreClick = useRef(false);
  const { tasks, current } = quickTasks(state);
  const warnings = planWarnings(dailyPlan(state, now));
  const warningSummary = warnings.map(({ label }) => label).join(' · ');
  const { petKind, petScale: scale, petVisible } = state.settings;
  const { action, canAnimate, play, playNext, stop } = usePetMotion({
    enabled: petVisible,
    ambient: !state.active && !expanded && !dragging && !state.alarm,
  });
  const done = state.tasks.filter(
    (t) => t.date === state.today && !t.removed && t.completed,
  ).length;
  const lastDone = useRef(done);
  useEffect(() => {
    if (done > lastDone.current) play('cheer');
    lastDone.current = done;
  }, [done, play]);
  useEffect(() => window.pad.onPetAlarmSide(setAlarmSide), []);
  useEffect(() => {
    window.pad.petResize(expanded);
  }, [expanded]);
  function resize(next: number) {
    const value = Math.round(Math.min(PET_SCALE_MAX, Math.max(PET_SCALE_MIN, next)) * 10) / 10;
    if (value !== scale) void run({ type: 'settings', settings: { petScale: value } });
  }
  function endPress() {
    const p = press.current;
    press.current = null;
    setDragging(false);
    if (p?.dragging) void window.pad.petDrag('end');
  }
  function collapse() {
    setExpanded(false);
    petButton.current?.focus({ preventScroll: true });
  }
  return (
    <div className="pet-surface" style={{ zoom: scale }} data-alarm-side={alarmSide ?? undefined}>
      <div
        className={`desktop-pet ${expanded ? 'expanded' : ''} ${dragging ? 'is-dragging' : ''}`}
        onKeyDown={(e) => {
          if (
            e.key === 'Escape' &&
            expanded &&
            !(e.target as HTMLElement).closest('[role="dialog"]')
          )
            collapse();
        }}
        onWheel={(e) => {
          if (e.ctrlKey) resize(scale + (e.deltaY < 0 ? PET_SCALE_STEP : -PET_SCALE_STEP));
        }}
      >
        <div className="pet-toolbar" role="toolbar" aria-label="Pet">
          <button
            aria-label="Chơi với pet"
            title={canAnimate ? 'Chơi với pet' : 'Đang giảm chuyển động theo cài đặt hệ thống'}
            disabled={!canAnimate}
            onClick={playNext}
          >
            <Sparkles size={13} />
          </button>
          <button
            aria-label="Thu nhỏ pet"
            title="Thu nhỏ (Ctrl + lăn chuột)"
            disabled={scale <= PET_SCALE_MIN + 1e-9}
            onClick={() => resize(scale - PET_SCALE_STEP)}
          >
            <Minus size={13} />
          </button>
          <button
            aria-label="Phóng to pet"
            title="Phóng to (Ctrl + lăn chuột)"
            disabled={scale >= PET_SCALE_MAX - 1e-9}
            onClick={() => resize(scale + PET_SCALE_STEP)}
          >
            <Plus size={13} />
          </button>
          <button
            className="pet-hide"
            aria-label="Ẩn pet"
            title="Ẩn pet — bật lại trong Cài đặt hoặc menu ở khay hệ thống"
            onClick={() => run({ type: 'settings', settings: { petVisible: false } })}
          >
            <X size={13} />
          </button>
        </div>
        <div className="pet-character">
          <button
            ref={petButton}
            className="pet-grab"
            title="Kéo để di chuyển · bấm để xem việc hôm nay"
            aria-label={expanded ? 'Thu gọn bảng điều khiển' : 'Mở bảng điều khiển pet'}
            aria-expanded={expanded}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              ignoreClick.current = false;
              e.currentTarget.setPointerCapture(e.pointerId);
              press.current = { x: e.screenX, y: e.screenY, dragging: false };
            }}
            onPointerMove={(e) => {
              const p = press.current;
              if (!p || p.dragging) return;
              if (Math.hypot(e.screenX - p.x, e.screenY - p.y) > DRAG_THRESHOLD) {
                p.dragging = true;
                ignoreClick.current = true;
                stop();
                setDragging(true);
                void window.pad.petDrag('start');
              }
            }}
            onPointerUp={endPress}
            onPointerCancel={endPress}
            onLostPointerCapture={endPress}
            onClick={(e) => {
              if (e.detail === 0 || !ignoreClick.current) {
                play('greet');
                setExpanded((open) => !open);
              }
            }}
          >
            <PetArt kind={petKind} action={action} working={!!state.active} animate={canAnimate} />
          </button>
          {notice && <div className="pet-messages">{notice}</div>}
        </div>
        <div className={`pet-dock ${warningSummary ? 'plan-at-risk' : ''}`}>
          <button
            className="pet-dock-toggle"
            aria-label="Danh sách công việc"
            aria-description={warningSummary || undefined}
            aria-expanded={expanded}
            aria-controls={expanded ? 'pet-task-list' : undefined}
            title={warningSummary ? `Chọn việc · ${warningSummary}` : 'Chọn việc'}
            onClick={() => setExpanded((open) => !open)}
          />
          <CurrentTask
            state={state}
            now={now}
            run={run}
            current={current}
            className="pet-controls"
            notify={notify}
            taskLabel={
              <div className="current-task-name">
                <span>{current?.name ?? 'Hôm nay đã hết việc'}</span>
                {warningSummary && (
                  <TriangleAlert className="pet-warning-icon" size={13} aria-hidden="true" />
                )}
              </div>
            }
          />
        </div>
        {expanded && (
          <div className="pet-popup" id="pet-task-list">
            <div className="pet-popup-title">
              {tasks.length > 0 && <strong>Việc chưa xong</strong>}
              <button className="icon-button" aria-label="Thu gọn" onClick={collapse}>
                <X size={17} />
              </button>
            </div>
            {warningSummary && <p className="pet-plan-summary">{warningSummary}</p>}
            <QuickList
              state={state}
              now={now}
              tasks={tasks}
              current={current}
              run={run}
              notify={notify}
            />
            <button className="soft-button" onClick={() => window.pad.window('open')}>
              <ExternalLink size={15} />
              Mở PADTracker
            </button>
          </div>
        )}
        {error && (
          <button className="pet-error" onClick={dismiss}>
            {error}
          </button>
        )}
      </div>
      {state.alarm && alarmSide && (
        <div className="pet-side">
          <TaskAlarmNotice alarm={state.alarm} run={run} className="pet-alarm" compact />
        </div>
      )}
    </div>
  );
}
