import { useEffect, useRef } from 'react';
import { Bell, Volume2, VolumeX } from 'lucide-react';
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
}: {
  alarm: NonNullable<Snapshot['alarm']>;
  run: Run;
  className?: string;
}) {
  const status = alarm.kind === 'target' ? 'Đã đủ thời gian' : 'Đã hoàn thành';
  return (
    <div className={`task-alarm ${className}`}>
      <Bell className="task-alarm-bell" size={18} aria-hidden="true" />
      <div className="task-alarm-text" role="alert">
        <span>{status}</span>
        <strong title={alarm.name}>{alarm.name}</strong>
      </div>
      <button
        className="soft-button"
        onClick={() => run({ type: 'alarm.dismiss', taskId: alarm.taskId })}
      >
        <VolumeX size={15} aria-hidden="true" />
        Tắt chuông
      </button>
    </div>
  );
}

export function PetAlarmButton({
  alarm,
  run,
}: {
  alarm: NonNullable<Snapshot['alarm']>;
  run: Run;
}) {
  const status = alarm.kind === 'target' ? 'Đã đủ thời gian' : 'Đã hoàn thành';
  const message = `${status} · ${alarm.name}`;
  return (
    <>
      <span className="pet-alarm-announcement" role="alert" aria-label={message}>
        {message}
      </span>
      <button
        className="pet-alarm"
        aria-label="Tắt chuông"
        title={`${message} · Tắt chuông`}
        onClick={() => run({ type: 'alarm.dismiss', taskId: alarm.taskId })}
      >
        <Volume2 size={15} aria-hidden="true" />
      </button>
    </>
  );
}
