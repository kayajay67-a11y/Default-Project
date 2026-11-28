import type { AppNotification, Database, ID, Profile, Row, TableName } from '../types';
import { localDateTime } from './date';
import { localAuth, type AuthUser } from './localAuth';
import { supabase } from './supabase';

const TABLES: TableName[] = ['tasks', 'activities', 'habits', 'habit_completions', 'reminders', 'notifications', 'notes'];
const DATA_PREFIX = 'mdr_local_data_';
const DATA_EVENT = 'mdr:data';
const emptyData = (): Database => ({
  tasks: [],
  activities: [],
  habits: [],
  habit_completions: [],
  reminders: [],
  notifications: [],
  notes: [],
});

export const backendMode = supabase ? 'supabase' : 'local';

const localKey = (userId: ID) => `${DATA_PREFIX}${userId}`;
const readLocal = (userId: ID): Database => {
  try {
    const raw = localStorage.getItem(localKey(userId));
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw) as Partial<Database>;
    return { ...emptyData(), ...parsed };
  } catch {
    return emptyData();
  }
};
const writeLocal = (userId: ID, data: Database) => {
  localStorage.setItem(localKey(userId), JSON.stringify(data));
  window.dispatchEvent(new Event(DATA_EVENT));
};

const sb = () => {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase as any;
};

export const store = {
  async getCurrentUser(): Promise<AuthUser | null> {
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      return data.user ? { id: data.user.id, email: data.user.email ?? '' } : null;
    }
    return localAuth.currentUser();
  },

  onAuthChange(cb: (user: AuthUser | null) => void): () => void {
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        cb(session?.user ? { id: session.user.id, email: session.user.email ?? '' } : null);
      });
      return () => data.subscription.unsubscribe();
    }
    return localAuth.subscribe(cb);
  },

  async signUp(email: string, password: string, fullName: string): Promise<AuthUser> {
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) throw error;
      if (!data.user) throw new Error('Could not create your account.');
      return { id: data.user.id, email: data.user.email ?? email };
    }
    return localAuth.signUp(email, password, fullName);
  },

  async signIn(email: string, password: string): Promise<AuthUser> {
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return { id: data.user.id, email: data.user.email ?? email };
    }
    return localAuth.signIn(email, password);
  },

  async signOut(): Promise<void> {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return;
    }
    localAuth.signOut();
    localAuth.emit();
  },

  async sendPasswordReset(email: string, localNewPassword?: string): Promise<void> {
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback`,
      });
      if (error) throw error;
      return;
    }
    if (!localNewPassword) throw new Error('Enter a new password for this browser account.');
    await localAuth.resetPassword(email, localNewPassword);
  },

  async updatePassword(password: string, currentPassword?: string): Promise<void> {
    if (!supabase) {
      if (!currentPassword) throw new Error('Enter your current password.');
      await localAuth.changePassword(currentPassword, password);
      return;
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  },

  async getProfile(user: AuthUser): Promise<Profile | null> {
    if (supabase) {
      const { data, error } = await sb()
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      if (error) throw error;
      if (data) return data as Profile;
      const now = localDateTime();
      const fallback: Profile = {
        id: user.id,
        email: user.email,
        full_name: user.email.split('@')[0],
        avatar_url: null,
        theme: 'light',
        time_format: '24h',
        week_start: 'monday',
        notifications_enabled: true,
        browser_notifications: true,
        due_alerts_enabled: true,
        reminder_lead_minutes: 10,
        created_at: now,
        updated_at: now,
      };
      const { data: inserted, error: insertError } = await sb().from('profiles').upsert(fallback).select().single();
      if (insertError) throw insertError;
      return inserted as Profile;
    }
    return localAuth.getProfile(user.id);
  },

  async updateProfile(user: AuthUser, patch: Partial<Profile>): Promise<Profile> {
    if (supabase) {
      const { data, error } = await sb()
        .from('profiles')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('id', user.id)
        .select()
        .single();
      if (error) throw error;
      return data as Profile;
    }
    const current = localAuth.getProfile(user.id);
    if (!current) throw new Error('Profile not found.');
    const next = { ...current, ...patch, updated_at: localDateTime() };
    localAuth.saveProfile(next);
    return next;
  },

  async loadAll(user: AuthUser): Promise<Database> {
    if (supabase) {
      const result = emptyData();
      await Promise.all(
        TABLES.map(async (table) => {
          const { data, error } = await sb().from(table).select('*').order('created_at', { ascending: false });
          if (error) throw error;
          (result as any)[table] = data ?? [];
        }),
      );
      return result;
    }
    return readLocal(user.id);
  },

  async create<T extends TableName>(user: AuthUser, table: T, values: Partial<Row<T>>): Promise<Row<T>> {
    const now = localDateTime();
    const row = {
      ...values,
      user_id: user.id,
      id: values.id ?? uid(),
      created_at: values.created_at ?? now,
      ...(table === 'habit_completions' || table === 'notifications' ? {} : { updated_at: (values as any).updated_at ?? now }),
    } as Row<T>;
    if (supabase) {
      const { data, error } = await sb().from(table).insert(row).select().single();
      if (error) throw error;
      window.dispatchEvent(new Event(DATA_EVENT));
      return data as Row<T>;
    }
    const data = readLocal(user.id);
    (data[table] as Row<T>[]).unshift(row);
    writeLocal(user.id, data);
    return row;
  },

  async update<T extends TableName>(user: AuthUser, table: T, id: ID, patch: Partial<Row<T>>): Promise<Row<T>> {
    if (supabase) {
      const { data, error } = await sb()
        .from(table)
        .update({ ...patch, ...(table === 'habit_completions' || table === 'notifications' ? {} : { updated_at: new Date().toISOString() }) })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      window.dispatchEvent(new Event(DATA_EVENT));
      return data as Row<T>;
    }
    const data = readLocal(user.id);
    const rows = data[table] as Row<T>[];
    const index = rows.findIndex((r) => r.id === id);
    if (index < 0) throw new Error('Record not found.');
    rows[index] = {
      ...rows[index],
      ...patch,
      ...(table === 'habit_completions' || table === 'notifications' ? {} : { updated_at: localDateTime() }),
    };
    writeLocal(user.id, data);
    return rows[index];
  },

  async remove(user: AuthUser, table: TableName, id: ID): Promise<void> {
    if (supabase) {
      const { error } = await sb().from(table).delete().eq('id', id);
      if (error) throw error;
      window.dispatchEvent(new Event(DATA_EVENT));
      return;
    }
    const data = readLocal(user.id);
    (data as any)[table] = (data[table] as { id: ID }[]).filter((r) => r.id !== id);
    writeLocal(user.id, data);
  },

  subscribeData(user: AuthUser | null, cb: () => void): () => void {
    const handlers: Array<() => void> = [];
    const custom = () => cb();
    window.addEventListener(DATA_EVENT, custom);
    handlers.push(() => window.removeEventListener(DATA_EVENT, custom));
    const storage = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith(DATA_PREFIX) || event.key.startsWith('mdr_local_profile_')) cb();
    };
    window.addEventListener('storage', storage);
    handlers.push(() => window.removeEventListener('storage', storage));
    const visibility = () => {
      if (document.visibilityState === 'visible') cb();
    };
    document.addEventListener('visibilitychange', visibility);
    handlers.push(() => document.removeEventListener('visibilitychange', visibility));

    const client = supabase;
    if (client && user) {
      const channel = client.channel(`mdr-${user.id}`);
      TABLES.forEach((table) => {
        channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => cb());
      });
      channel.subscribe();
      handlers.push(() => {
        void client.removeChannel(channel);
      });
    }
    return () => handlers.forEach((h) => h());
  },

  async insertNotification(user: AuthUser, notification: Omit<AppNotification, 'id' | 'created_at' | 'read'>): Promise<AppNotification | null> {
    if (supabase) {
      const { data, error } = await sb()
        .from('notifications')
        .upsert({ ...notification, read: false }, { onConflict: 'dedupe_key', ignoreDuplicates: true })
        .select()
        .maybeSingle();
      if (error) throw error;
      return (data as AppNotification) ?? null;
    }
    const data = readLocal(user.id);
    if (notification.dedupe_key && data.notifications.some((n) => n.dedupe_key === notification.dedupe_key)) return null;
    const row: AppNotification = {
      ...notification,
      id: uid(),
      read: false,
      created_at: new Date().toISOString(),
    };
    data.notifications.unshift(row);
    writeLocal(user.id, data);
    return row;
  },
};

function uid(): ID {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `i_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}
