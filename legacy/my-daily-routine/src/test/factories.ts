import type { Activity, AppNotification, Habit, HabitCompletion, Note, Profile, Reminder, Task } from '../types';
import { localDateTime } from '../lib/date';

const now = localDateTime();

export const profile = (overrides: Partial<Profile> = {}): Profile => ({
  id: 'user-1',
  email: 'ada@example.com',
  full_name: 'Ada Lovelace',
  avatar_url: null,
  theme: 'light',
  time_format: '24h',
  week_start: 'monday',
  notifications_enabled: true,
  browser_notifications: false,
  due_alerts_enabled: true,
  reminder_lead_minutes: 10,
  created_at: now,
  updated_at: now,
  ...overrides,
});

export const task = (overrides: Partial<Task> = {}): Task => ({
  id: 'task-1',
  user_id: 'user-1',
  title: 'Write report',
  description: '',
  due_date: '2026-11-28',
  due_time: '10:00',
  priority: 'high',
  category: 'Work',
  tags: [],
  completed: false,
  completed_at: null,
  created_at: now,
  updated_at: now,
  ...overrides,
});

export const activity = (overrides: Partial<Activity> = {}): Activity => ({
  id: 'activity-1',
  user_id: 'user-1',
  title: 'Standup',
  description: '',
  date: '2026-11-28',
  start_time: '09:00',
  end_time: '09:30',
  category: 'Work',
  color: '#2563eb',
  completed: false,
  created_at: now,
  updated_at: now,
  ...overrides,
});

export const habit = (overrides: Partial<Habit> = {}): Habit => ({
  id: 'habit-1',
  user_id: 'user-1',
  name: 'Reading',
  description: '',
  color: '#6366f1',
  icon: '📚',
  weekly_target: 7,
  archived: false,
  created_at: now,
  updated_at: now,
  ...overrides,
});

export const completion = (date: string, habitId = 'habit-1'): HabitCompletion => ({
  id: `completion-${habitId}-${date}`,
  user_id: 'user-1',
  habit_id: habitId,
  date,
  created_at: now,
});

export const reminder = (overrides: Partial<Reminder> = {}): Reminder => ({
  id: 'reminder-1',
  user_id: 'user-1',
  title: 'Take medicine',
  message: 'Remember your dose',
  remind_at: new Date(Date.now() - 60_000).toISOString(),
  category: 'Health',
  reference_type: 'custom',
  reference_id: null,
  enabled: true,
  notified_at: null,
  created_at: now,
  updated_at: now,
  ...overrides,
});

export const notification = (overrides: Partial<AppNotification> = {}): AppNotification => ({
  id: 'notification-1',
  user_id: 'user-1',
  title: 'Test',
  body: 'Body',
  type: 'system',
  reference_id: null,
  dedupe_key: null,
  read: false,
  created_at: now,
  ...overrides,
});

export const note = (overrides: Partial<Note> = {}): Note => ({
  id: 'note-1',
  user_id: 'user-1',
  title: 'Idea',
  content: 'A great idea',
  category: 'Personal',
  pinned: false,
  color: '#6366f1',
  created_at: now,
  updated_at: now,
  ...overrides,
});
