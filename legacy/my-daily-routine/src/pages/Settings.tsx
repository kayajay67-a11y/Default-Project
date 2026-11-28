import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Bell, Download, Image as ImageIcon, LogOut, Moon, Save, Sun, Monitor } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { useTheme } from '../hooks/useTheme';
import { useToast } from '../hooks/useToast';
import { exportData } from '../lib/analytics';
import { currentPermission, notificationSupported, requestNotificationPermission, showNotification } from '../lib/notifications';
import { store } from '../lib/store';
import type { ThemePreference, TimeFormat, WeekStart } from '../types';
import { ConfirmDialog, ErrorBanner, Field, PageHeader, SegmentedControl, useBusy } from '../components/ui';

export function Settings() {
  const { profile, updateProfile, signOut, mode } = useAuth();
  const { data, notify } = useData();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const [form, setForm] = useState({ full_name: '', avatar_url: '' });
  const [busy, setBusy] = useBusy();
  const [permission, setPermission] = useState(currentPermission());
  const [password, setPassword] = useState({ current: '', next: '' });
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) setForm({ full_name: profile.full_name, avatar_url: profile.avatar_url ?? '' });
  }, [profile]);

  if (!profile) return <div className="card-pad">Loading settings…</div>;

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await updateProfile({ full_name: form.full_name.trim() || profile.email.split('@')[0], avatar_url: form.avatar_url || null });
      toast('Profile saved.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save profile.'); }
    finally { setBusy(false); }
  };

  const uploadAvatar = (file: File) => {
    if (file.size > 1_500_000) { toast('Please choose an image smaller than 1.5 MB.', 'error'); return; }
    const reader = new FileReader();
    reader.onload = () => { setForm((f) => ({ ...f, avatar_url: String(reader.result) })); toast('Image ready — save your profile to apply it.'); };
    reader.readAsDataURL(file);
  };

  const sendTest = async () => {
    const result = notificationSupported() ? await requestNotificationPermission() : 'unsupported';
    setPermission(result);
    await showNotification('My Daily Routine', 'This is a test notification. You’re all set!', `test-${Date.now()}`);
    await notify({ title: 'Test notification', body: 'Browser and in-app notifications are working.', type: 'system', reference_id: null, dedupe_key: null });
    toast('Test notification sent.');
  };

  const exportJson = () => {
    const blob = new Blob([exportData(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-daily-routine-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Your data has been exported.');
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      await store.updatePassword(password.next, password.current || undefined);
      setPassword({ current: '', next: '' });
      toast('Password updated.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not update password.'); }
  };

  const Card = ({ title, children, icon }: { title: string; children: ReactNode; icon?: ReactNode }) => (
    <section className="card-pad">
      <h2 className="section-title mb-5 flex items-center gap-2">{icon}{title}</h2>{children}
    </section>
  );

  return (
    <div className="animate-fade-in">
      <PageHeader title="Settings" subtitle={`Manage your profile, preferences and data · ${mode === 'supabase' ? 'Cloud sync enabled' : 'Local browser storage'}`} />
      {error && <ErrorBanner message={error} />}

      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Profile" icon={<ImageIcon className="h-5 w-5 text-navy-500" />}>
          <form className="space-y-4" onSubmit={(e) => void saveProfile(e)}>
            <div className="flex items-center gap-4">
              {form.avatar_url ? <img src={form.avatar_url} alt="Profile preview" className="h-16 w-16 rounded-2xl object-cover" /> : <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-100 text-xl font-extrabold text-navy-700 dark:bg-navy-900 dark:text-navy-200">{(form.full_name || profile.email).slice(0, 2).toUpperCase()}</div>}
              <div><button type="button" className="btn-secondary !py-2 !text-xs" onClick={() => fileRef.current?.click()}>Upload picture</button><p className="muted mt-1.5 text-xs">JPG/PNG up to 1.5 MB</p><input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) uploadAvatar(file); }} /></div>
            </div>
            <Field label="Full name"><input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
            <Field label="Email"><input className="input opacity-70" value={profile.email} disabled /></Field>
            <Field label="Picture URL" hint="Or paste a link to an image."><input className="input" value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} placeholder="https://…" /></Field>
            <button className="btn-primary" type="submit" disabled={busy}><Save className="h-4 w-4" /> {busy ? 'Saving…' : 'Save profile'}</button>
          </form>
        </Card>

        <div className="space-y-5">
          <Card title="Appearance" icon={<Sun className="h-5 w-5 text-navy-500" />}>
            <p className="label">Theme</p>
            <div className="grid grid-cols-3 gap-2">
              {([['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'System', Monitor]] as Array<[ThemePreference, string, typeof Sun]>).map(([value, label, Icon]) => (
                <button key={value} onClick={() => void setTheme(value)} className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${theme === value ? 'border-navy-500 bg-navy-50 text-navy-700 dark:bg-navy-900/40 dark:text-navy-200' : 'text-[var(--muted)] hover:bg-ink-50 dark:hover:bg-ink-800'}`} style={theme === value ? undefined : { borderColor: 'var(--border)' }}>
                  <Icon className="h-5 w-5" />{label}
                </button>
              ))}
            </div>
          </Card>

          <Card title="Preferences" icon={<Bell className="h-5 w-5 text-navy-500" />}>
            <div className="space-y-4">
              <div><p className="label">Time format</p><SegmentedControl ariaLabel="Time format" value={profile.time_format} onChange={(v: TimeFormat) => void updateProfile({ time_format: v })} options={[{ value: '24h', label: '24-hour' }, { value: '12h', label: '12-hour' }]} /></div>
              <div><p className="label">Week starts on</p><SegmentedControl ariaLabel="Week start" value={profile.week_start} onChange={(v: WeekStart) => void updateProfile({ week_start: v })} options={[{ value: 'monday', label: 'Monday' }, { value: 'sunday', label: 'Sunday' }]} /></div>
              <label className="flex items-center justify-between gap-3 text-sm font-medium"><span>In-app notifications</span><input type="checkbox" className="h-4 w-4" checked={profile.notifications_enabled} onChange={(e) => void updateProfile({ notifications_enabled: e.target.checked })} /></label>
              <label className="flex items-center justify-between gap-3 text-sm font-medium"><span>Browser notifications</span><input type="checkbox" className="h-4 w-4" checked={profile.browser_notifications} onChange={(e) => void updateProfile({ browser_notifications: e.target.checked })} /></label>
              <label className="flex items-center justify-between gap-3 text-sm font-medium"><span>Overdue task alerts</span><input type="checkbox" className="h-4 w-4" checked={profile.due_alerts_enabled} onChange={(e) => void updateProfile({ due_alerts_enabled: e.target.checked })} /></label>
              <label className="flex items-center justify-between gap-3 text-sm font-medium"><span>Reminder lead time (min)</span><input type="number" min={0} max={120} className="input !w-24" value={profile.reminder_lead_minutes} onChange={(e) => void updateProfile({ reminder_lead_minutes: Math.max(0, Math.min(120, Number(e.target.value))) })} /></label>
              <div className="flex flex-wrap items-center gap-2 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
                <button className="btn-secondary !text-xs" onClick={() => void sendTest()}>Send test notification</button>
                <span className="text-xs text-[var(--muted)]">Browser permission: {permission}</span>
              </div>
            </div>
          </Card>
        </div>

        <Card title="Data export & account">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4" style={{ borderColor: 'var(--border)' }}>
              <div><p className="font-bold text-[var(--text)]">Export your data</p><p className="muted mt-0.5 text-xs">Download all tasks, activities, habits, reminders and notes as JSON.</p></div>
              <button className="btn-secondary" onClick={exportJson}><Download className="h-4 w-4" /> Export</button>
            </div>
            <form className="rounded-xl border p-4" style={{ borderColor: 'var(--border)' }} onSubmit={(e) => void changePassword(e)}>
              <p className="font-bold text-[var(--text)]">Change password</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field label="Current password"><input className="input" type="password" value={password.current} onChange={(e) => setPassword({ ...password, current: e.target.value })} autoComplete="current-password" /></Field>
                <Field label="New password"><input className="input" type="password" value={password.next} onChange={(e) => setPassword({ ...password, next: e.target.value })} autoComplete="new-password" /></Field>
              </div>
              <button className="btn-secondary mt-3 !text-xs" type="submit">Update password</button>
            </form>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 p-4 dark:border-rose-900/60">
              <div><p className="font-bold text-rose-600 dark:text-rose-300">Sign out</p><p className="muted mt-0.5 text-xs">End your session on this device.</p></div>
              <button className="btn-danger !text-xs" onClick={() => setConfirmSignOut(true)}><LogOut className="h-4 w-4" /> Sign out</button>
            </div>
          </div>
        </Card>

        <Card title="Notifications & background limits">
          <p className="text-sm leading-relaxed text-[var(--muted)]">Alerts are checked every 20 seconds while the app is open, plus immediately when you return to the tab. Browser notifications use the Notification API and are deduplicated so the same reminder never fires twice.</p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">When the app is fully closed, browsers do not run JavaScript timers. Reliable background delivery requires web push with a server-side scheduler and a VAPID key; this app includes a service worker for installability and foreground delivery, but does not include a push backend. Keep the app open for time-critical reminders.</p>
          {mode === 'local' && <p className="mt-3 rounded-xl bg-navy-50 p-3 text-xs text-navy-800 dark:bg-navy-950/40 dark:text-navy-200">Local mode stores your account and data in this browser only. Clearing site data removes it — use Data export to keep a backup.</p>}
        </Card>
      </div>

      <ConfirmDialog open={confirmSignOut} title="Sign out?" message="You'll need to sign in again to access your data." confirmLabel="Sign out" onCancel={() => setConfirmSignOut(false)} onConfirm={async () => { await signOut(); setConfirmSignOut(false); }} />
    </div>
  );
}
