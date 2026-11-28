import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Profile } from '../types';
import { store, backendMode } from '../lib/store';
import type { AuthUser } from '../lib/localAuth';

interface AuthContextValue {
  user: AuthUser | null;
  profile: Profile | null;
  loading: boolean;
  mode: 'supabase' | 'local';
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string, localNewPassword?: string) => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const current = await store.getCurrentUser();
      setUser(current);
      setProfile(current ? await store.getProfile(current) : null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProfile();
    return store.onAuthChange(async (next) => {
      setUser(next);
      setProfile(next ? await store.getProfile(next) : null);
      setLoading(false);
    });
  }, [refreshProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      mode: backendMode,
      signUp: async (email, password, fullName) => {
        await store.signUp(email, password, fullName);
        await refreshProfile();
      },
      signIn: async (email, password) => {
        await store.signIn(email, password);
        await refreshProfile();
      },
      signOut: async () => {
        await store.signOut();
        setProfile(null);
        setUser(null);
      },
      sendPasswordReset: (email, localNewPassword) => store.sendPasswordReset(email, localNewPassword),
      updateProfile: async (patch) => {
        if (!user) throw new Error('You must be signed in.');
        const updated = await store.updateProfile(user, patch);
        setProfile(updated);
      },
      refreshProfile,
    }),
    [user, profile, loading, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider.');
  return ctx;
}
