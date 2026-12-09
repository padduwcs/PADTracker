import { CircleStop, Repeat2, RotateCcw } from 'lucide-react';
import type { DailyTask } from '../../shared/model';
import type { Run } from '../types';

export function RepeatTaskButton({
  task,
  run,
  focus = false,
}: {
  task: DailyTask;
  run: Run;
  focus?: boolean;
}) {
  return (
    <button
      type="button"
      className={focus ? 'timer-button cream repeat-button' : 'repeat-button'}
      aria-label={`Lặp hằng ngày cho ${task.name}`}
      aria-pressed={task.repeats}
      title={task.repeats ? 'Đang lặp hằng ngày · bấm để tắt' : 'Lặp hằng ngày'}
      onClick={() => run({ type: 'daily.repeat', id: task.id, repeats: !task.repeats })}
    >
      <Repeat2 size={focus ? 20 : 15} strokeWidth={2.1} />
    </button>
  );
}

export function completionItem(task: DailyTask, run: Run) {
  return {
    label: task.completed ? 'Mở lại việc' : 'Kết thúc việc',
    icon: task.completed ? <RotateCcw size={14} /> : <CircleStop size={14} />,
    action: () => void run({ type: 'daily.complete', id: task.id, completed: !task.completed }),
  };
}
