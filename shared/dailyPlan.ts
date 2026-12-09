import { dayDate, durationText, elapsed, endOfDay, wholeSeconds, type Snapshot } from './model';

const DAY = 24 * 60 * 60 * 1000;

export function dailyPlan(state: Snapshot, now: number) {
  let total = 0;
  let flexible = 0;
  let planned = 0;
  let credited = 0;
  let remaining = 0;

  for (const task of state.tasks) {
    if (task.date !== state.today) continue;
    const spent = elapsed(task, state, now);
    total += spent;
    if (!task.duration) flexible += spent;
    if (task.removed || !task.duration) continue;

    const target = task.duration * 60000;
    const towardTarget = Math.min(spent, target);
    planned += target;
    credited += towardTarget;
    if (!task.completed) remaining += target - towardTarget;
  }

  const timeLeft = Math.max(0, endOfDay(dayDate(state.today)) - now);
  return {
    total: wholeSeconds(total),
    flexible: wholeSeconds(flexible),
    planned,
    credited: wholeSeconds(credited),
    progress: planned ? Math.floor((credited / planned) * 100) : 0,
    remaining,
    dayOverage: Math.max(0, planned - DAY),
    timeLeft,
    shortfall: Math.max(0, remaining - timeLeft),
  };
}

export function outstandingTime(ms: number): string {
  const unit = ms < 60000 ? 1000 : 60000;
  return durationText(Math.ceil(ms / unit) * unit);
}

export function planWarnings(plan: ReturnType<typeof dailyPlan>) {
  const warnings: { label: string; detail: string }[] = [];
  if (plan.dayOverage > 0) {
    warnings.push({ label: 'Vượt 24 giờ', detail: `Vượt ${durationText(plan.dayOverage)}` });
  }
  if (plan.shortfall > 0) {
    warnings.push({
      label: `Thiếu ${outstandingTime(plan.shortfall)}`,
      detail: `Còn ${durationText(plan.timeLeft)} đến hết ngày`,
    });
  }
  return warnings;
}
