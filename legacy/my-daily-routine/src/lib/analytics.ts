import { addDaysISO, localDate, parseDateOnly } from './date';
import type { Activity, Database, Habit, HabitCompletion, Task } from '../types';

export const percent = (done: number, total: number) => (total === 0 ? 0 : Math.round((done / total) * 100));

export function taskStats(tasks: Task[], today: string = localDate()) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const todayTasks = tasks.filter((t) => t.due_date === today);
  const dueToday = todayTasks.length;
  const doneToday = todayTasks.filter((t) => t.completed).length;
  const overdue = tasks.filter((t) => !t.completed && t.due_date && t.due_date < today).length;
  return {
    total,
    completed,
    pending: total - completed,
    dueToday,
    doneToday,
    productivity: percent(doneToday, dueToday),
    overall: percent(completed, total),
    overdue,
  };
}

export function activityStats(activities: Activity[], today: string = localDate()) {
  const todayItems = activities.filter((a) => a.date === today).sort((a, b) => a.start_time.localeCompare(b.start_time));
  return {
    total: activities.length,
    today: todayItems.length,
    completedToday: todayItems.filter((a) => a.completed).length,
    upcoming: activities.filter((a) => a.date >= today && !a.completed).sort((a, b) =>
      `${a.date}${a.start_time}`.localeCompare(`${b.date}${b.start_time}`),
    ),
  };
}

export function dailyProductivity(tasks: Task[], days = 14, end: string = localDate()) {
  return Array.from({ length: days }, (_, i) => {
    const date = addDaysISO(end, i - (days - 1));
    const dayTasks = tasks.filter((t) => t.due_date === date);
    return {
      date,
      label: parseDateOnly(date).toLocaleDateString(undefined, { weekday: 'short' }),
      completed: dayTasks.filter((t) => t.completed).length,
      pending: dayTasks.filter((t) => !t.completed).length,
      percentage: percent(dayTasks.filter((t) => t.completed).length, dayTasks.length),
    };
  });
}

export function weeklyCompletion(tasks: Task[], weeks = 8, end: string = localDate()) {
  return Array.from({ length: weeks }, (_, i) => {
    const endOfWeekDate = addDaysISO(end, -(i * 7));
    const startOfWeekDate = addDaysISO(endOfWeekDate, -6);
    const inWeek = tasks.filter((t) => t.due_date && t.due_date >= startOfWeekDate && t.due_date <= endOfWeekDate);
    return {
      label: `W${i + 1}`,
      start: startOfWeekDate,
      completed: inWeek.filter((t) => t.completed).length,
      pending: inWeek.filter((t) => !t.completed).length,
      percentage: percent(inWeek.filter((t) => t.completed).length, inWeek.length),
    };
  }).reverse();
}

export function monthlyProductivity(tasks: Task[], year: number, month: number) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, i) => {
    const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
    const dayTasks = tasks.filter((t) => t.due_date === date);
    return {
      day: i + 1,
      completed: dayTasks.filter((t) => t.completed).length,
      pending: dayTasks.filter((t) => !t.completed).length,
      percentage: percent(dayTasks.filter((t) => t.completed).length, dayTasks.length),
    };
  });
}

export function categoryDistribution(tasks: Task[]) {
  const counts = new Map<string, number>();
  tasks.forEach((t) => counts.set(t.category, (counts.get(t.category) ?? 0) + 1));
  return [...counts.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function habitCompletionRate(habits: Habit[], completions: HabitCompletion[], days = 7, end: string = localDate()) {
  const active = habits.filter((h) => !h.archived);
  let possible = 0;
  let done = 0;
  for (const habit of active) {
    for (let i = 0; i < days; i++) {
      const date = addDaysISO(end, -i);
      possible += 1;
      if (completions.some((c) => c.habit_id === habit.id && c.date === date)) done += 1;
    }
  }
  return { done, possible, percentage: percent(done, possible), active: active.length };
}

export function habitWeekly(habits: Habit[], completions: HabitCompletion[], end: string = localDate()) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDaysISO(end, i - 6);
    const active = habits.filter((h) => !h.archived);
    const done = active.filter((h) => completions.some((c) => c.habit_id === h.id && c.date === date)).length;
    return {
      label: parseDateOnly(date).toLocaleDateString(undefined, { weekday: 'short' }),
      date,
      done,
      total: active.length,
      percentage: percent(done, active.length),
    };
  });
}

export function habitStreak(habitId: string, completions: HabitCompletion[], today: string = localDate()): number {
  const dates = new Set(completions.filter((c) => c.habit_id === habitId).map((c) => c.date));
  let cursor = today;
  if (!dates.has(cursor)) cursor = addDaysISO(cursor, -1);
  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

export function habitMonthly(habitId: string, completions: HabitCompletion[], year: number, month: number) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const done = new Set(
    completions
      .filter((c) => c.habit_id === habitId && c.date.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`))
      .map((c) => c.date),
  );
  return Array.from({ length: daysInMonth }, (_, i) => ({
    day: i + 1,
    date: `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`,
    done: done.has(`${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`),
  }));
}

export function exportData(data: Database) {
  return JSON.stringify({ exported_at: new Date().toISOString(), ...data }, null, 2);
}
