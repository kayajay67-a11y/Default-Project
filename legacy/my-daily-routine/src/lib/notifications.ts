import type { AuthUser } from './localAuth';
import { store } from './store';
import { combineDateTime, formatTime } from './date';
import type { Database, Profile } from '../types';

export type PermissionState = NotificationPermission | 'unsupported';

export function notificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function currentPermission(): PermissionState {
  return notificationSupported() ? Notification.permission : 'unsupported';
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (!notificationSupported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}

export async function showNotification(title: string, body: string, tag: string): Promise<void> {
  if (!notificationSupported() || Notification.permission !== 'granted') return;
  try {
    const registration = await navigator.serviceWorker?.ready;
    if (registration?.showNotification) {
      await registration.showNotification(title, { body, tag, icon: '/icons/icon.svg', badge: '/icons/icon.svg' });
    } else {
      new Notification(title, { body, tag, icon: '/icons/icon.svg' });
    }
  } catch {
    // Notification surfaces differ between browsers; in-app notifications still work.
  }
}

export interface ReminderCheckResult {
  sent: number;
  errors: string[];
}

/** Runs in the foreground only. Safe to call repeatedly: every alert has a unique dedupe key. */
export async function runReminderCheck(
  user: AuthUser,
  profile: Profile,
  data: Database,
  addMinutesAgo = 0,
): Promise<ReminderCheckResult> {
  const result: ReminderCheckResult = { sent: 0, errors: [] };
  if (!profile.notifications_enabled) return result;
  const now = new Date(Date.now() + addMinutesAgo * 60_000);
  const existing = new Set(data.notifications.map((n) => n.dedupe_key).filter(Boolean));

  for (const reminder of data.reminders) {
    if (!reminder.enabled || reminder.notified_at) continue;
    const lead = reminder.reference_type === 'custom' ? 0 : profile.reminder_lead_minutes;
    const due = new Date(reminder.remind_at).getTime() - lead * 60_000;
    if (due > now.getTime()) continue;
    const key = `reminder:${reminder.id}`;
    if (existing.has(key)) {
      await store.update(user, 'reminders', reminder.id, { notified_at: new Date().toISOString() });
      continue;
    }
    try {
      const created = await store.insertNotification(user, {
        user_id: user.id,
        title: reminder.title,
        body: reminder.message || `Reminder for ${formatTime(new Date(reminder.remind_at).toTimeString().slice(0, 5), profile.time_format)}`,
        type: 'reminder',
        reference_id: reminder.reference_id,
        dedupe_key: key,
      });
      await store.update(user, 'reminders', reminder.id, { notified_at: new Date().toISOString() });
      if (!created) continue;
      if (profile.browser_notifications) await showNotification(reminder.title, reminder.message || 'You have a reminder.', key);
      existing.add(key);
      result.sent += 1;
    } catch (error) {
      result.errors.push(error instanceof Error ? error.message : 'Failed to send reminder.');
    }
  }

  if (profile.due_alerts_enabled) {
    for (const task of data.tasks) {
      if (task.completed || !task.due_date || !task.due_time) continue;
      const due = combineDateTime(task.due_date, task.due_time);
      if (!due || due.getTime() > now.getTime()) continue;
      const key = `overdue:${task.id}:${task.due_date}`;
      if (existing.has(key)) continue;
      try {
        const created = await store.insertNotification(user, {
          user_id: user.id,
          title: 'Task is overdue',
          body: `“${task.title}” was due ${formatTime(task.due_time, profile.time_format)}.`,
          type: 'overdue',
          reference_id: task.id,
          dedupe_key: key,
        });
        if (!created) continue;
        if (profile.browser_notifications) await showNotification('Task is overdue', `“${task.title}” was due.`, key);
        existing.add(key);
        result.sent += 1;
      } catch (error) {
        result.errors.push(error instanceof Error ? error.message : 'Failed to send overdue alert.');
      }
    }
  }
  return result;
}

export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js').catch(() => {
    // PWA notifications are optional; foreground scheduling still works.
  });
}
