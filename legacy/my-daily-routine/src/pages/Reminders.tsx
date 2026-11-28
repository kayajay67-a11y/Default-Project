import { useMemo, useState, type FormEvent } from 'react';
import { Bell, BellOff, Check, CheckCheck, Clock3, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Category, Reminder } from '../types';
import { CATEGORIES, CATEGORY_COLORS } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { useToast } from '../hooks/useToast';
import { useNewRequest } from '../hooks/useNewRequest';
import { combineDateTime, formatRelative, localDate, localTime } from '../lib/date';
import { currentPermission, notificationSupported, requestNotificationPermission } from '../lib/notifications';
import { hasErrors, reminderErrors } from '../lib/validation';
import { navigate } from '../lib/navigation';
import { Badge, ConfirmDialog, EmptyState, Field, Modal, PageHeader, SegmentedControl, useBusy } from '../components/ui';

type FormState = { title: string; message: string; remind_date: string; remind_time: string; category: Category; reference: string };

const blank = (): FormState => ({ title: '', message: '', remind_date: localDate(), remind_time: localTime(new Date(Date.now() + 60 * 60_000)), category: 'Personal', reference: 'custom' });

export function Reminders() {
  const { profile, updateProfile } = useAuth();
  const { data, create, update, remove, markRead, markAllRead } = useData();
  const { toast } = useToast();
  const [tab, setTab] = useState<'upcoming' | 'history'>('upcoming');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [form, setForm] = useState(blank());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useBusy();
  const [deleting, setDeleting] = useState<Reminder | null>(null);
  const [permission, setPermission] = useState(currentPermission());

  useNewRequest(() => { setEditing(null); setForm(blank()); setOpen(true); });

  const upcoming = useMemo(
    () => data.reminders.filter((r) => r.enabled).sort((a, b) => a.remind_at.localeCompare(b.remind_at)),
    [data.reminders],
  );
  const past = useMemo(() => data.reminders.filter((r) => !r.enabled), [data.reminders]);

  const openEdit = (reminder: Reminder) => {
    const when = new Date(reminder.remind_at);
    setEditing(reminder);
    setForm({ title: reminder.title, message: reminder.message, remind_date: localDate(when), remind_time: localTime(when), category: reminder.category, reference: reminder.reference_type === 'custom' ? 'custom' : `${reminder.reference_type}:${reminder.reference_id ?? ''}` });
    setErrors({});
    setOpen(true);
  };

  const enablePermission = async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    toast(result === 'granted' ? 'Browser notifications enabled.' : result === 'denied' ? 'Browser notifications are blocked in site settings.' : 'Browser notifications are not supported here.', result === 'granted' ? 'success' : 'info');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const when = combineDateTime(form.remind_date, form.remind_time);
    const next = reminderErrors({ title: form.title, message: form.message, remind_at: when?.toISOString() ?? '' });
    setErrors(next);
    if (hasErrors(next) || !when) return;
    setBusy(true);
    try {
      const [reference_type, reference_id] = form.reference.split(':');
      const payload = {
        title: form.title.trim(),
        message: form.message.trim(),
        remind_at: when.toISOString(),
        category: form.category,
        reference_type: (reference_type === 'task' || reference_type === 'activity' ? reference_type : 'custom') as Reminder['reference_type'],
        reference_id: reference_id || null,
        enabled: true,
        notified_at: null,
      };
      if (editing) { await update('reminders', editing.id, payload); toast('Reminder updated.'); }
      else { await create('reminders', payload); toast('Reminder created. We’ll alert you when it’s due.'); }
      setOpen(false);
    } catch (error) { toast(error instanceof Error ? error.message : 'Could not save reminder.', 'error'); }
    finally { setBusy(false); }
  };

  const toggle = async (reminder: Reminder) => {
    try { await update('reminders', reminder.id, { enabled: !reminder.enabled }); toast(reminder.enabled ? 'Reminder disabled.' : 'Reminder enabled.'); }
    catch (error) { toast(error instanceof Error ? error.message : 'Could not update reminder.', 'error'); }
  };

  const setReference = (value: string) => {
    setForm({ ...form, reference: value });
    if (value.startsWith('task:')) {
      const task = data.tasks.find((t) => t.id === value.slice(5));
      if (task?.due_date) setForm((f) => ({ ...f, reference: value, remind_date: task.due_date!, remind_time: task.due_time ?? '09:00' }));
    } else if (value.startsWith('activity:')) {
      const activity = data.activities.find((a) => a.id === value.slice(9));
      if (activity) setForm((f) => ({ ...f, reference: value, remind_date: activity.date, remind_time: activity.start_time }));
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Reminders" subtitle="Never miss what matters. Alerts appear in-app and in your browser." actions={<button className="btn-primary" onClick={() => { setEditing(null); setForm(blank()); setOpen(true); }}><Plus className="h-4 w-4" /> New reminder</button>} />

      <div className="card-pad mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-600 dark:bg-navy-900/50 dark:text-navy-300"><Bell className="h-5 w-5" /></div>
          <div><p className="font-bold text-[var(--text)]">Browser notifications</p><p className="muted mt-0.5">Status: {permission === 'granted' ? 'Enabled' : permission === 'denied' ? 'Blocked by browser' : permission === 'unsupported' ? 'Not supported' : 'Not enabled'}</p></div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4" checked={profile?.notifications_enabled ?? false} onChange={(e) => void updateProfile({ notifications_enabled: e.target.checked })} /> In-app alerts</label>
          <button className="btn-secondary" onClick={() => void enablePermission()} disabled={permission === 'granted' || !notificationSupported()}>{permission === 'granted' ? 'Enabled' : 'Enable browser alerts'}</button>
        </div>
      </div>

      <div className="mb-4"><SegmentedControl ariaLabel="Reminder tabs" value={tab} onChange={setTab} options={[{ value: 'upcoming', label: `Upcoming (${upcoming.length})` }, { value: 'history', label: 'Notification history' }]} /></div>

      {tab === 'upcoming' ? (
        upcoming.length === 0 ? (
          <EmptyState title="No active reminders" description="Create a reminder to get notified about a task, activity or anything else." icon={<BellOff className="h-6 w-6" />} action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New reminder</button>} />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {upcoming.map((reminder) => {
              const isPast = new Date(reminder.remind_at).getTime() < Date.now();
              return (
                <div key={reminder.id} className="card !rounded-xl !p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${CATEGORY_COLORS[reminder.category]}1a`, color: CATEGORY_COLORS[reminder.category] }}><Clock3 className="h-5 w-5" /></div>
                    <div className="min-w-0 flex-1"><p className="font-bold text-[var(--text)]">{reminder.title}</p>{reminder.message && <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">{reminder.message}</p>}<p className={`mt-2 flex items-center gap-1 text-xs font-semibold ${isPast ? 'text-rose-500' : 'text-[var(--muted)]'}`}><Clock3 className="h-3.5 w-3.5" /> {formatRelative(reminder.remind_at)}</p></div>
                    <Badge color={CATEGORY_COLORS[reminder.category]}>{reminder.category}</Badge>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
                    <label className="flex items-center gap-2 text-xs font-semibold text-[var(--muted)]"><input type="checkbox" className="h-4 w-4" checked={reminder.enabled} onChange={() => void toggle(reminder)} /> Active</label>
                    <div className="flex gap-1"><button className="btn-ghost !p-2" onClick={() => openEdit(reminder)} aria-label={`Edit ${reminder.title}`}><Pencil className="h-4 w-4" /></button><button className="btn-ghost !p-2 text-rose-500" onClick={() => setDeleting(reminder)} aria-label={`Delete ${reminder.title}`}><Trash2 className="h-4 w-4" /></button></div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="card-pad">
          <div className="mb-4 flex items-center justify-between"><h2 className="section-title">Notification history</h2><button className="btn-secondary !py-1.5 !text-xs" onClick={() => void markAllRead()} disabled={data.notifications.every((n) => n.read)}><CheckCheck className="h-3.5 w-3.5" /> Mark all read</button></div>
          {data.notifications.length === 0 ? <EmptyState title="No notifications yet" description="Reminders and overdue alerts will be stored here." icon={<Bell className="h-6 w-6" />} /> : (
            <div className="space-y-2">{data.notifications.map((n) => (
              <div key={n.id} className={`flex items-start gap-3 rounded-xl border p-3 ${n.read ? 'opacity-65' : 'bg-navy-50/50 dark:bg-navy-950/30'}`} style={{ borderColor: 'var(--border)' }}>
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-ink-300' : 'bg-navy-500'}`} />
                <div className="min-w-0 flex-1"><p className="font-bold text-[var(--text)]">{n.title}</p><p className="text-sm text-[var(--muted)]">{n.body}</p><p className="mt-1 text-xs text-[var(--muted)]">{formatRelative(n.created_at)}</p></div>
                {!n.read && <button className="btn-ghost !p-2" onClick={() => void markRead(n.id)} aria-label={`Mark ${n.title} as read`}><Check className="h-4 w-4" /></button>}
              </div>
            ))}</div>
          )}
          {past.length > 0 && <div className="mt-5 border-t pt-4" style={{ borderColor: 'var(--border)' }}><p className="muted mb-2">{past.length} disabled reminder(s)</p><button className="btn-secondary !py-1.5 !text-xs" onClick={() => navigate('settings')}>Manage preferences</button></div>}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit reminder' : 'New reminder'} footer={<><button className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" type="submit" form="reminder-form" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create reminder'}</button></>}>
        <form id="reminder-form" className="space-y-4" onSubmit={(e) => void submit(e)} noValidate>
          <Field label="Title" required error={errors.title}><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Take a break" autoFocus /></Field>
          <Field label="Message" error={errors.message}><textarea className="input min-h-20 resize-y" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Optional note" /></Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Date" required error={errors.remind_at}><input type="date" className="input" value={form.remind_date} onChange={(e) => setForm({ ...form, remind_date: e.target.value })} /></Field>
            <Field label="Time" required><input type="time" className="input" value={form.remind_time} onChange={(e) => setForm({ ...form, remind_time: e.target.value })} /></Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Category"><select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Link to" hint="Optional. Dates are filled in automatically."><select className="input" value={form.reference} onChange={(e) => setReference(e.target.value)}><option value="custom">Custom reminder</option><optgroup label="Tasks">{data.tasks.map((t) => <option key={t.id} value={`task:${t.id}`}>{t.title}</option>)}</optgroup><optgroup label="Activities">{data.activities.map((a) => <option key={a.id} value={`activity:${a.id}`}>{a.title}</option>)}</optgroup></select></Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} title="Delete reminder?" message={`“${deleting?.title ?? ''}” will be permanently removed.`} onCancel={() => setDeleting(null)} onConfirm={async () => { if (!deleting) return; try { await remove('reminders', deleting.id); toast('Reminder deleted.'); } catch (e) { toast(e instanceof Error ? e.message : 'Delete failed.', 'error'); } setDeleting(null); }} />
    </div>
  );
}
