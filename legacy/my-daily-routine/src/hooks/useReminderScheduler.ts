import { useEffect, useRef } from 'react';
import { useAuth } from './useAuth';
import { useData } from './useData';
import { runReminderCheck } from '../lib/notifications';

/** Foreground reminder loop: checks every 20s and immediately on tab focus/data changes. */
export function useReminderScheduler(): void {
  const { user, profile } = useAuth();
  const { data } = useData();
  const latest = useRef({ user, profile, data });
  latest.current = { user, profile, data };

  useEffect(() => {
    const check = () => {
      const { user: u, profile: p, data: d } = latest.current;
      if (!u || !p || !d) return;
      void runReminderCheck(u, p, d);
    };
    check();
    const timer = window.setInterval(check, 20_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', check);
    };
  }, []);

  useEffect(() => {
    const { user: u, profile: p, data: d } = latest.current;
    if (!u || !p) return;
    void runReminderCheck(u, p, d);
  }, [data, profile]);
}
