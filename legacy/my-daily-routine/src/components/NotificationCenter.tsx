import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Inbox } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { formatRelative } from '../lib/date';
import { navigate } from '../lib/navigation';
import { EmptyState } from './ui';

export function NotificationCenter() {
  const { user } = useAuth();
  const { data, markRead, markAllRead } = useData();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = data.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  if (!user) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        className="relative rounded-xl p-2.5 text-[var(--muted)] transition hover:bg-ink-100 hover:text-[var(--text)] dark:hover:bg-ink-800"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-[min(380px,calc(100vw-2rem))] animate-fade-in overflow-hidden rounded-2xl border shadow-card" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card-bg)' }}>
          <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
            <h3 className="font-bold text-[var(--text)]">Notifications</h3>
            <button
              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-600 hover:underline disabled:opacity-50 dark:text-navy-300"
              disabled={busy || unread === 0}
              onClick={async () => { setBusy(true); try { await markAllRead(); } finally { setBusy(false); } }}
            >
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          </div>
          <div className="scrollbar-thin max-h-[60vh] overflow-y-auto p-2">
            {data.notifications.length === 0 ? (
              <EmptyState title="All caught up" description="Reminders and overdue alerts will appear here." icon={<Bell className="h-6 w-6" />} />
            ) : (
              data.notifications.slice(0, 30).map((item) => (
                <button
                  key={item.id}
                  className={`mb-1 w-full rounded-xl p-3 text-left transition hover:bg-ink-50 dark:hover:bg-ink-800 ${item.read ? 'opacity-65' : 'bg-navy-50/60 dark:bg-navy-900/30'}`}
                  onClick={async () => {
                    if (!item.read) await markRead(item.id);
                    if (item.type === 'overdue') navigate('tasks');
                    else if (item.type === 'reminder') navigate('reminders');
                    setOpen(false);
                  }}
                >
                  <div className="flex items-start gap-2.5">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.read ? 'bg-ink-300' : 'bg-navy-500'}`} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--text)]">{item.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-[var(--muted)]">{item.body}</p>
                      <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-[var(--muted)]">{formatRelative(item.created_at)}</p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
          <div className="border-t px-4 py-2 text-center" style={{ borderColor: 'var(--border)' }}>
            <button className="text-xs font-semibold text-navy-600 hover:underline dark:text-navy-300" onClick={() => { navigate('reminders'); setOpen(false); }}>
              <Inbox className="mr-1 inline h-3.5 w-3.5" /> Manage reminders
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
