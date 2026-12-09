import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { clock, elapsed, hoursMinutes, type DailyTask, type Snapshot } from '../../shared/model';
import type { Notify, Run } from '../types';
import { Dialog } from './ui';

interface Preview {
  initial: number;
  seconds: number;
  max: number;
  adjustmentId: string | null;
}

const rangeKeys = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
];

function rangeEnd(spent: number, target: number) {
  if (target && spent <= target) return target;
  const halfHour = 30 * 60;
  return Math.max(halfHour, (Math.floor(spent / halfHour) + 1) * halfHour);
}

function parseTime(value: string) {
  const match = /^(\d+):([0-5]\d)(?::([0-5]\d))?$/.exec(value.trim());
  if (!match) return null;
  const time = (Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3] ?? 0)) * 1000;
  return Number.isSafeInteger(time) ? time : null;
}

export default function TaskTimeControl({
  task,
  state,
  now,
  run,
  notify,
  layout = 'row',
  children,
}: {
  task: DailyTask;
  state: Snapshot;
  now: number;
  run: Run;
  notify: Notify;
  layout?: 'row' | 'compact' | 'dock';
  children: ReactNode;
}) {
  const spent = elapsed(task, state, now);
  const target = task.duration * 60;
  const [preview, setPreview] = useState<Preview | null>(null);
  const interaction = useRef<Preview | null>(null);
  const [saving, setSaving] = useState(false);
  const [entry, setEntry] = useState<{
    value: string;
    initial: number;
    adjustmentId: string | null;
  } | null>(null);
  const [invalid, setInvalid] = useState(false);
  const seconds = preview?.seconds ?? Math.floor(spent / 1000);
  const max = preview?.max ?? rangeEnd(seconds, target);
  const reached = target > 0 && seconds >= target;
  const label = `Chỉnh thời gian đã làm của ${task.name}`;
  const timeLabel = clock(seconds * 1000).replace(/^0(?=\d:)/, '');
  const timeClass = `row-time num ${reached ? 'target-reached' : ''}`;

  async function save(time: number, expectedAdjustmentId: string | null) {
    setSaving(true);
    const result = await run({
      type: 'time.adjust',
      id: task.id,
      elapsed: time,
      expectedAdjustmentId,
    });
    setSaving(false);
    if (!result) return false;
    const adjustmentId = result.tasks.find((t) => t.id === task.id)?.adjustmentId;
    if (adjustmentId && adjustmentId !== expectedAdjustmentId) {
      notify('Đã chỉnh thời gian', () => {
        void run({ type: 'time.undo', id: task.id, adjustmentId });
      });
    }
    return true;
  }
  function begin() {
    if (saving || interaction.current) return;
    interaction.current = { initial: seconds, seconds, max, adjustmentId: task.adjustmentId };
    setPreview(interaction.current);
  }
  function cancel() {
    if (!interaction.current) return;
    interaction.current = null;
    setPreview(null);
  }
  function commit() {
    const draft = interaction.current;
    if (!draft) return;
    interaction.current = null;
    if (draft.seconds === draft.initial) setPreview(null);
    else void save(draft.seconds * 1000, draft.adjustmentId).finally(() => setPreview(null));
  }

  const timeButton = (
    <button
      type="button"
      className={timeClass}
      aria-label={`${label}, ${clock(seconds * 1000)}${reached ? ', đạt mục tiêu' : ''}`}
      title={reached ? 'Đạt mục tiêu · bấm để chỉnh thời gian' : 'Bấm để nhập thời gian'}
      onPointerDown={(e) => e.stopPropagation()}
      disabled={saving}
      onClick={() => {
        setInvalid(false);
        setEntry({
          value: clock(spent),
          initial: Math.floor(spent / 1000) * 1000,
          adjustmentId: task.adjustmentId,
        });
      }}
    >
      {timeLabel}
      <small>{target ? ` / ${hoursMinutes(target * 1000)}` : ' · Linh hoạt'}</small>
    </button>
  );
  const slider = (
    <input
      className="task-time-slider"
      type="range"
      min={0}
      max={max}
      value={seconds}
      aria-disabled={saving || undefined}
      aria-label={label}
      aria-valuetext={clock(seconds * 1000)}
      title="Kéo để chỉnh thời gian đã làm"
      style={
        {
          '--slider-color': task.color,
          '--slider-fill': `${(seconds / max) * 100}%`,
        } as CSSProperties
      }
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.button !== 0) return;
        begin();
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={commit}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && interaction.current) {
          e.stopPropagation();
          cancel();
        }
        if (rangeKeys.includes(e.key)) {
          e.stopPropagation();
          begin();
        }
      }}
      onKeyUp={(e) => {
        if (rangeKeys.includes(e.key)) commit();
      }}
      onBlur={commit}
      onChange={(e) => {
        if (saving) return;
        const next = e.currentTarget.valueAsNumber;
        if (interaction.current) {
          interaction.current = { ...interaction.current, seconds: next };
          setPreview(interaction.current);
        } else void save(next * 1000, task.adjustmentId);
      }}
    />
  );

  return (
    <div className={`time-control-${layout}`}>
      <div className="task-time-title">
        {children}
        {layout === 'dock' && <strong className={timeClass}>{clock(seconds * 1000)}</strong>}
        {layout === 'row' && timeButton}
      </div>
      {layout === 'compact' ? (
        <div className="quick-time-track">
          {slider}
          {timeButton}
        </div>
      ) : (
        slider
      )}
      {entry &&
        createPortal(
          <Dialog title="Chỉnh thời gian đã làm" close={() => setEntry(null)} small>
            <form
              className="manual-time-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const time = parseTime(entry.value);
                if (time === null) return setInvalid(true);
                if (time === entry.initial || (await save(time, entry.adjustmentId)))
                  setEntry(null);
              }}
            >
              <label className="field-label" htmlFor="manual-time-input">
                {task.name}
              </label>
              <input
                id="manual-time-input"
                className="manual-time-input num"
                data-autofocus
                autoComplete="off"
                value={entry.value}
                aria-invalid={invalid || undefined}
                aria-describedby="manual-time-hint"
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => {
                  setInvalid(false);
                  setEntry({ ...entry, value: e.target.value });
                }}
              />
              <p id="manual-time-hint" className={invalid ? 'field-error' : 'manual-time-hint'}>
                {invalid ? 'Nhập theo dạng giờ:phút:giây, ví dụ 0:25:00.' : 'Giờ:phút:giây'}
              </p>
              <div className="dialog-actions">
                <button type="button" className="soft-button" onClick={() => setEntry(null)}>
                  Hủy
                </button>
                <button className="primary-button" disabled={saving}>
                  Lưu
                </button>
              </div>
            </form>
          </Dialog>,
          document.body,
        )}
    </div>
  );
}
