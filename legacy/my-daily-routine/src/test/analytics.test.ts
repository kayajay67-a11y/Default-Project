import { describe, expect, it } from 'vitest';
import { categoryDistribution, dailyProductivity, exportData, habitCompletionRate, habitStreak, taskStats } from '../lib/analytics';
import { activity, completion, habit, task } from './factories';

describe('analytics', () => {
  it('derives task statistics from records', () => {
    const tasks = [
      task({ id: '1', completed: true }),
      task({ id: '2', due_date: null }),
      task({ id: '3' }),
      task({ id: '4', due_date: '2026-11-27' }),
    ];
    const stats = taskStats(tasks, '2026-11-28');
    expect(stats.total).toBe(4);
    expect(stats.completed).toBe(1);
    expect(stats.pending).toBe(3);
    expect(stats.dueToday).toBe(2);
    expect(stats.productivity).toBe(50);
    expect(stats.overdue).toBe(1);
  });

  it('builds daily productivity series only from real tasks', () => {
    const series = dailyProductivity([task({ completed: true }), task()], 2, '2026-11-28');
    expect(series).toHaveLength(2);
    expect(series[1]).toMatchObject({ date: '2026-11-28', completed: 1, pending: 1, percentage: 50 });
  });

  it('computes habit streaks and completion rates', () => {
    const dates = ['2026-11-28', '2026-11-27', '2026-11-26'];
    const completions = dates.map((d) => completion(d));
    expect(habitStreak('habit-1', completions, '2026-11-28')).toBe(3);
    expect(habitCompletionRate([habit()], completions, 7, '2026-11-28')).toMatchObject({ done: 3, possible: 7 });
    expect(habitStreak('habit-1', [], '2026-11-28')).toBe(0);
  });

  it('groups tasks by category and exports data', () => {
    const tasks = [task({ id: '1' }), task({ id: '2' }), task({ id: '3', category: 'Health' })];
    expect(categoryDistribution(tasks)).toEqual([{ name: 'Work', value: 2 }, { name: 'Health', value: 1 }]);
    const exported = JSON.parse(exportData({ tasks, activities: [], habits: [], habit_completions: [], reminders: [], notifications: [], notes: [] }));
    expect(exported.tasks).toHaveLength(3);
    expect(exported.exported_at).toBeTruthy();
  });
});
