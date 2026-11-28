import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ThemePreference } from '../types';
import { useAuth } from './useAuth';

interface ThemeContextValue {
  theme: ThemePreference;
  isDark: boolean;
  setTheme: (theme: ThemePreference) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function systemDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { profile, updateProfile } = useAuth();
  const [theme, setThemeState] = useState<ThemePreference>(profile?.theme ?? 'system');
  const [systemPref, setSystemPref] = useState(systemDark());

  useEffect(() => {
    setThemeState(profile?.theme ?? 'system');
  }, [profile?.theme, profile?.id]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return;
    const listener = (event: MediaQueryListEvent) => setSystemPref(event.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  const isDark = theme === 'dark' || (theme === 'system' && systemPref);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#0b1020' : '#312e81');
  }, [isDark]);

  const setTheme = useCallback(
    async (next: ThemePreference) => {
      setThemeState(next);
      try {
        await updateProfile({ theme: next });
      } catch {
        // Keep the local selection if the profile write fails.
      }
    },
    [updateProfile],
  );

  const value = useMemo(() => ({ theme, isDark, setTheme }), [theme, isDark, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider.');
  return ctx;
}
