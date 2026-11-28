import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppNotification, Database, ID, Row, TableName } from '../types';
import { store } from '../lib/store';
import type { AuthUser } from '../lib/localAuth';
import { useAuth } from './useAuth';

const emptyData: Database = {
  tasks: [],
  activities: [],
  habits: [],
  habit_completions: [],
  reminders: [],
  notifications: [],
  notes: [],
};

type CreateInput<T extends TableName> = Partial<Row<T>>;

interface DataContextValue {
  data: Database;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  create: <T extends TableName>(table: T, values: CreateInput<T>) => Promise<Row<T>>;
  update: <T extends TableName>(table: T, id: ID, patch: Partial<Row<T>>) => Promise<Row<T>>;
  remove: (table: TableName, id: ID) => Promise<void>;
  markRead: (id: ID, read?: boolean) => Promise<void>;
  markAllRead: () => Promise<void>;
  notify: (input: Omit<AppNotification, 'id' | 'created_at' | 'read' | 'user_id'>) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

function requireUser(user: AuthUser | null): AuthUser {
  if (!user) throw new Error('You must be signed in to change data.');
  return user;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [data, setData] = useState<Database>(emptyData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setData(emptyData);
      setLoading(false);
      return;
    }
    try {
      const next = await store.loadAll(user);
      setData(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your data.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    setLoading(true);
    void refresh();
  }, [refresh]);

  useEffect(() => store.subscribeData(user, () => void refresh()), [user, refresh]);

  const value = useMemo<DataContextValue>(
    () => ({
      data,
      loading,
      error,
      refresh,
      create: async (table, values) => {
        const row = await store.create(requireUser(user), table, values as any);
        await refresh();
        return row as Row<typeof table>;
      },
      update: async (table, id, patch) => {
        const row = await store.update(requireUser(user), table, id, patch as any);
        await refresh();
        return row as Row<typeof table>;
      },
      remove: async (table, id) => {
        await store.remove(requireUser(user), table, id);
        await refresh();
      },
      markRead: async (id, read = true) => {
        await store.update(requireUser(user), 'notifications', id, { read });
        await refresh();
      },
      markAllRead: async () => {
        await Promise.all(data.notifications.filter((n) => !n.read).map((n) => store.update(requireUser(user), 'notifications', n.id, { read: true })));
        await refresh();
      },
      notify: async (input) => {
        const current = requireUser(user);
        await store.insertNotification(current, { ...input, user_id: current.id });
        await refresh();
      },
    }),
    [data, loading, error, refresh, user],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider.');
  return ctx;
}
