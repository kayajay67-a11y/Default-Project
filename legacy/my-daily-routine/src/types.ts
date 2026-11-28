export type ID = string;
export type ISODate = string;
export type DateOnly = string; // YYYY-MM-DD
export type TimeOnly = string; // HH:mm

export const CATEGORIES = ['Personal', 'Work', 'Study', 'Exercise', 'Health', 'Family', 'Travel', 'Other'] as const;
export type Category = (typeof CATEGORIES)[number];

export const PRIORITIES = ['low', 'medium', 'high'] as const;
export type Priority = (typeof PRIORITIES)[number];

export type ThemePreference = 'light' | 'dark' | 'system';
export type TimeFormat = '12h' | '24h';
export type WeekStart = 'monday' | 'sunday';

export interface Profile {
  id: ID;
  email: string;
  full_name: string;
  avatar_url: string | null;
  theme: ThemePreference;
  time_format: TimeFormat;
  week_start: WeekStart;
  notifications_enabled: boolean;
  browser_notifications: boolean;
  due_alerts_enabled: boolean;
  reminder_lead_minutes: number;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface Task {
  id: ID;
  user_id: ID;
  title: string;
  description: string;
  due_date: DateOnly | null;
  due_time: TimeOnly | null;
  priority: Priority;
  category: Category;
  tags: string[];
  completed: boolean;
  completed_at: ISODate | null;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface Activity {
  id: ID;
  user_id: ID;
  title: string;
  description: string;
  date: DateOnly;
  start_time: TimeOnly;
  end_time: TimeOnly;
  category: Category;
  color: string;
  completed: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface Habit {
  id: ID;
  user_id: ID;
  name: string;
  description: string;
  color: string;
  icon: string;
  weekly_target: number;
  archived: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface HabitCompletion {
  id: ID;
  user_id: ID;
  habit_id: ID;
  date: DateOnly;
  created_at: ISODate;
}

export interface Reminder {
  id: ID;
  user_id: ID;
  title: string;
  message: string;
  remind_at: ISODate;
  category: Category;
  reference_type: 'task' | 'activity' | 'custom';
  reference_id: ID | null;
  enabled: boolean;
  notified_at: ISODate | null;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface AppNotification {
  id: ID;
  user_id: ID;
  title: string;
  body: string;
  type: 'reminder' | 'overdue' | 'system';
  reference_id: ID | null;
  dedupe_key: string | null;
  read: boolean;
  created_at: ISODate;
}

export interface Note {
  id: ID;
  user_id: ID;
  title: string;
  content: string;
  category: Category;
  pinned: boolean;
  color: string;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface Database {
  tasks: Task[];
  activities: Activity[];
  habits: Habit[];
  habit_completions: HabitCompletion[];
  reminders: Reminder[];
  notifications: AppNotification[];
  notes: Note[];
}

export type TableName = keyof Database;
export type Row<T extends TableName> = Database[T][number];

export const CATEGORY_COLORS: Record<Category, string> = {
  Personal: '#8b5cf6',
  Work: '#2563eb',
  Study: '#0ea5e9',
  Exercise: '#f59e0b',
  Health: '#10b981',
  Family: '#ec4899',
  Travel: '#14b8a6',
  Other: '#64748b',
};

export const NOTE_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
