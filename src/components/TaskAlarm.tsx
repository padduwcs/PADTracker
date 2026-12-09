import { useEffect, useRef } from 'react';
import { Bell, VolumeX } from 'lucide-react';
import type { Snapshot } from '../../shared/model';
import type { Run } from '../types';

/** Only the main window mounts this, including when it is hidden in the tray. */
export function TaskAlarmAudio() {
  const audio = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const player = audio.current!;
    void player.play().catch(() => {
      // The visual alarm stays available if the audio device cannot play.
    });
    return () => player.pause();
  }, []);
  return <audio ref={audio} src="./audio/task-chime.wav" loop preload="auto" />;
}

export function TaskAlarmNotice({
  alarm,
  run,
  className = '',
  compact = false,
}: {
  alarm: NonNullable<Snapshot['alarm']>;
  run: Run;
  className?: string;
  compact?: boolean;
}) {
  const status = alarm.kind === 'target' ? 'Đã đủ thời gian' : 'Đã hoàn thành';
  const message = `${status} · ${alarm.name}`;
  return (
    <div className={`task-alarm ${className}`}>
      {!compact && <Bell className="task-alarm-bell" size={18} aria-hidden="true" />}
      <div className="task-alarm-text" role="alert" aria-label={compact ? message : undefined}>
        {!compact && <span>{status}</span>}
        <strong title={compact ? message : alarm.name}>{alarm.name}</strong>
      </div>
      <button
        className={compact ? 'icon-button' : 'soft-button'}
        aria-label={compact ? 'Tắt chuông' : undefined}
        title={compact ? 'Tắt chuông' : undefined}
        onClick={() => run({ type: 'alarm.dismiss', taskId: alarm.taskId })}
      >
        <VolumeX size={15} aria-hidden="true" />
        {!compact && 'Tắt chuông'}
      </button>
    </div>
  );
}
