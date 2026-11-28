import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CalendarDays, ChevronDown, LogOut, Menu, Plus, Settings, UserRound, X } from 'lucide-react';
import { NAV_ITEMS, currentSection, navigate, type SectionId } from '../lib/navigation';
import { useAuth } from '../hooks/useAuth';
import { NotificationCenter } from './NotificationCenter';

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-navy-600 to-purple-600 text-white shadow-soft">
        <CalendarDays className="h-5 w-5" />
      </div>
      {!compact && <div className="leading-tight"><p className="text-sm font-extrabold tracking-tight text-[var(--text)]">My Daily Routine</p><p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--muted)]">Plan · Focus · Grow</p></div>}
    </div>
  );
}

function NavList({ active, onNavigate }: { active: SectionId; onNavigate: (id: SectionId) => void }) {
  return (
    <nav className="space-y-1" aria-label="Main navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const selected = active === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            aria-current={selected ? 'page' : undefined}
            className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${selected ? 'bg-navy-700 text-white shadow-soft dark:bg-navy-600' : 'text-[var(--muted)] hover:bg-navy-50 hover:text-navy-700 dark:hover:bg-navy-900/40 dark:hover:text-navy-200'}`}
          >
            <Icon className={`h-[18px] w-[18px] shrink-0 ${selected ? 'text-white' : 'text-ink-400 group-hover:text-navy-500'}`} />
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

function QuickAdd({ onNavigate }: { onNavigate: (id: SectionId) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button className="btn-primary" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Quick create">
        <Plus className="h-4 w-4" /><span className="hidden sm:inline">Quick add</span>
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-52 animate-fade-in rounded-xl border p-1.5 shadow-card" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card-bg)' }}>
          {([
            ['schedule', 'New activity'],
            ['tasks', 'New task'],
            ['reminders', 'New reminder'],
            ['notes', 'New note'],
          ] as Array<[SectionId, string]>).map(([id, label]) => (
            <button key={id} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[var(--text)] hover:bg-ink-50 dark:hover:bg-ink-800" onClick={() => { onNavigate(id); setOpen(false); }}>
              <Plus className="h-3.5 w-3.5 text-navy-500" /> {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const initials = (profile?.full_name || profile?.email || 'U').slice(0, 2).toUpperCase();
  return (
    <div className="relative" ref={ref}>
      <button className="flex items-center gap-2 rounded-xl p-1 pr-2 transition hover:bg-ink-100 dark:hover:bg-ink-800" onClick={() => setOpen((v) => !v)} aria-label="Account menu" aria-expanded={open}>
        {profile?.avatar_url ? (
          <img src={profile.avatar_url} alt="" className="h-8 w-8 rounded-lg object-cover" />
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-navy-500 to-purple-500 text-xs font-bold text-white">{initials}</span>
        )}
        <ChevronDown className="h-3.5 w-3.5 text-[var(--muted)]" />
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-56 animate-fade-in rounded-xl border p-1.5 shadow-card" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card-bg)' }}>
          <div className="border-b px-3 py-2.5" style={{ borderColor: 'var(--border)' }}>
            <p className="truncate text-sm font-bold text-[var(--text)]">{profile?.full_name}</p>
            <p className="truncate text-xs text-[var(--muted)]">{profile?.email}</p>
          </div>
          <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[var(--text)] hover:bg-ink-50 dark:hover:bg-ink-800" onClick={() => { navigate('settings'); setOpen(false); }}><UserRound className="h-4 w-4" /> Profile settings</button>
          <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[var(--text)] hover:bg-ink-50 dark:hover:bg-ink-800" onClick={() => { navigate('settings'); setOpen(false); }}><Settings className="h-4 w-4" /> Preferences</button>
          <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40" onClick={() => void signOut()}><LogOut className="h-4 w-4" /> Sign out</button>
        </div>
      )}
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<SectionId>(currentSection());
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    const onHash = () => { setActive(currentSection()); setDrawer(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (id: SectionId) => { navigate(id); setActive(id); setDrawer(false); };

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r px-4 py-5 lg:flex" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border)' }}>
        <div className="px-2"><Logo /></div>
        <div className="mt-8 flex-1 overflow-y-auto scrollbar-thin"><NavList active={active} onNavigate={go} /></div>
        <div className="rounded-2xl bg-gradient-to-br from-navy-700 to-purple-700 p-4 text-white">
          <p className="text-sm font-bold">Make today count</p>
          <p className="mt-1 text-xs text-white/75">Small steps, every day, add up to remarkable results.</p>
        </div>
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[82%] max-w-80 flex-col border-r p-4 animate-slide-in" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border)' }}>
            <div className="mb-7 flex items-center justify-between"><Logo /><button className="btn-ghost !p-2" onClick={() => setDrawer(false)} aria-label="Close menu"><X className="h-5 w-5" /></button></div>
            <div className="flex-1 overflow-y-auto scrollbar-thin"><NavList active={active} onNavigate={go} /></div>
          </div>
        </div>
      )}

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 border-b backdrop-blur-xl" style={{ borderColor: 'var(--border)', backgroundColor: 'color-mix(in srgb, var(--card-bg) 88%, transparent)' }}>
          <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
            <button className="rounded-xl p-2 text-[var(--muted)] hover:bg-ink-100 dark:hover:bg-ink-800 lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
            <div className="lg:hidden"><Logo compact /></div>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <QuickAdd onNavigate={go} />
              <NotificationCenter />
              <UserMenu />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 pb-28 pt-6 sm:px-6 lg:pb-12">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 lg:hidden" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card-bg)' }} aria-label="Mobile navigation">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {NAV_ITEMS.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const selected = active === item.id;
            return (
              <button key={item.id} onClick={() => go(item.id)} className={`flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-2 text-[10px] font-semibold ${selected ? 'text-navy-600 dark:text-navy-300' : 'text-[var(--muted)]'}`} aria-current={selected ? 'page' : undefined}>
                <Icon className={`h-5 w-5 ${selected ? 'text-navy-600 dark:text-navy-300' : ''}`} />{item.label.split(' ')[0]}
              </button>
            );
          })}
          <button onClick={() => setDrawer(true)} className="flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-2 text-[10px] font-semibold text-[var(--muted)]"><Menu className="h-5 w-5" />More</button>
        </div>
      </nav>
    </div>
  );
}
