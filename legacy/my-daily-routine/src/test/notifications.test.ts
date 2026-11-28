import { describe, expect, it } from 'vitest';
import { runReminderCheck } from '../lib/notifications';
import { store } from '../lib/store';
import { profile, reminder, task } from './factories';
import type { Database } from '../types';

const empty = (): Database => ({ tasks: [], activities: [], habits: [], habit_completions: [], reminders: [], notifications: [], notes: [] });
const user = { id: 'user-1', email: 'ada@example.com' };

describe('foreground reminder scheduler', () => {
  it('creates a due reminder notification exactly once', async () => {
    const data = empty();
    const due = await store.create(user, 'reminders', reminder());
    data.reminders.push(due);
    const first = await runReminderCheck(user, profile(), data);
    expect(first.sent).toBe(1);
    expect(first.errors).toEqual([]);

    const stored = await store.loadAll(user);
    expect(stored.notifications).toHaveLength(1);
    expect(stored.notifications[0]).toMatchObject({ title: 'Take medicine', dedupe_key: 'reminder:reminder-1' });
    expect(stored.reminders[0].notified_at).toBeTruthy();

    const second = await runReminderCheck(user, profile(), stored);
    expect(second.sent).toBe(0);
    expect((await store.loadAll(user)).notifications).toHaveLength(1);
  });

  it('does not notify for future reminders or disabled profiles', async () => {
    const data = empty();
    data.reminders.push(reminder({ id: 'future', remind_at: new Date(Date.now() + 86_400_000).toISOString() }));
    expect((await runReminderCheck(user, profile(), data)).sent).toBe(0);

    data.reminders[0] = reminder({ id: 'past' });
    expect((await runReminderCheck(user, profile({ notifications_enabled: false }), data)).sent).toBe(0);
  });

  it('alerts once per overdue task per day', async () => {
    const data = empty();
    data.tasks.push(task({ id: 'overdue-1', due_date: '2020-01-01', due_time: '08:00' }));
    const first = await runReminderCheck(user, profile(), data);
    expect(first.sent).toBe(1);
    const stored = await store.loadAll(user);
    expect(stored.notifications[0]).toMatchObject({ type: 'overdue', dedupe_key: 'overdue:overdue-1:2020-01-01' });
    expect((await runReminderCheck(user, profile(), stored)).sent).toBe(0);
  });
});
