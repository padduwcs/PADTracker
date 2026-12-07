import { useEffect, useState } from 'react';
import { Play, Pause, Square, ChevronDown, ExternalLink } from 'lucide-react';
import { clock, elapsed, type Snapshot } from '../../shared/model';
import type { Run } from '../types';
import Otter from '../Otter';
import { TaskIcon } from './ui';
import { QuickList, quickTasks } from './QuickPanel';

export default function Pet({
  state,
  now,
  run,
  error,
  dismiss,
}: {
  state: Snapshot;
  now: number;
  run: Run;
  error: string;
  dismiss: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const { tasks, current } = quickTasks(state);
  useEffect(() => {
    window.pad.petResize(expanded);
  }, [expanded]);
  return (
    <div className={`desktop-pet ${expanded ? 'expanded' : ''}`}>
      <div className="pet-character">
        <div className="pet-drag-zone" title="Kéo để di chuyển" />
        <button
          aria-label={expanded ? 'Thu gọn bảng điều khiển' : 'Mở bảng điều khiển pet'}
          onClick={() => setExpanded(!expanded)}
        >
          <Otter working={!!state.active} />
        </button>
        <div className="pet-cushion" aria-hidden="true" />
      </div>
      <div className="pet-controls">
        <TaskIcon task={current || { icon: '🌱', color: '#4d9993' }} small />
        <button className="pet-task-name" onClick={() => setExpanded(!expanded)}>
          <span>{current?.name || 'Một ngày thật nhẹ nhàng'}</span>
          <strong>
            {current ? clock(elapsed(current, state, now)) : 'Chọn việc bạn muốn làm'}
          </strong>
        </button>
        <button
          className="row-play playing"
          disabled={!current}
          aria-label={state.active ? 'Tạm dừng' : 'Bắt đầu'}
          onClick={() =>
            current &&
            run(state.active ? { type: 'timer.pause' } : { type: 'timer.start', id: current.id })
          }
        >
          {state.active ? (
            <Pause size={15} fill="currentColor" />
          ) : (
            <Play size={14} fill="currentColor" />
          )}
        </button>
        <button
          className="pet-stop"
          disabled={!state.active}
          aria-label="Dừng"
          title="Dừng tính giờ"
          onClick={() => run({ type: 'timer.stop' })}
        >
          <Square size={13} fill="currentColor" />
        </button>
      </div>
      {expanded && (
        <div className="pet-popup">
          <div className="pet-popup-title">
            <strong>Hôm nay của bạn</strong>
            <button className="icon-button" aria-label="Thu gọn" onClick={() => setExpanded(false)}>
              <ChevronDown size={17} />
            </button>
          </div>
          <QuickList tasks={tasks} current={current} run={run} />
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
  );
}
