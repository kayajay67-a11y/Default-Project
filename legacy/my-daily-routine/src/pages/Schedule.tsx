import { useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, CalendarClock, Check, Clock3, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Activity, Category } from '../types';
import { CATEGORIES, CATEGORY_COLORS } from '../types';
import { useData } from '../hooks/useData';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useNewRequest } from '../hooks/useNewRequest';
import { activityErrors, hasErrors } from '../lib/validation';
import { durationLabel, formatTime, localDate, overlaps } from '../lib/date';
import { Badge, ConfirmDialog, EmptyState, Field, Modal, PageHeader, useBusy } from '../components/ui';

const blank = () => ({
  title: '',
  description: '',
  date: localDate(),
  start_time: '09:00',
  end_time: '10:00',
  category: 'Personal' as Category,
  color: CATEGORY_COLORS.Personal,
  completed: false,
});

export function Schedule() {
  const { data, create, update, remove } = useData();
  const { profile } = useAuth();
  const { toast } = useToast();
  const [date, setDate] = useState(localDate());
  const [editing, setEditing] = useState<Activity | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useBusy();
  const [deleting, setDeleting] = useState<Activity | null>(null);
  const fmt = profile?.time_format ?? '24h';

  useNewRequest(() => { setEditing(null); setForm(blank()); setOpen(true); });

  const items = useMemo(
    () => data.activities.filter((a) => a.date === date).sort((a, b) => a.start_time.localeCompare(b.start_time)),
    [data.activities, date],
  );
  const conflicts = useMemo(
    () => items.filter((a) => a.id !== editing?.id && overlaps(form, a)),
    [items, form, editing],
  );

  const openEdit = (activity: Activity) => {
    setEditing(activity);
    setForm({ ...activity });
    setErrors({});
    setOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next = activityErrors(form);
    setErrors(next);
    if (hasErrors(next)) return;
    setBusy(true);
    try {
      if (editing) {
        await update('activities', editing.id, form);
        toast('Activity updated.');
      } else {
        await create('activities', form);
        toast('Activity added to your schedule.');
      }
      setOpen(false);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save activity.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleComplete = async (activity: Activity) => {
    try {
      await update('activities', activity.id, { completed: !activity.completed });
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update activity.', 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="My Schedule"
        subtitle="Plan your day on a chronological timeline and spot conflicts early."
        actions={
          <>
            <input type="date" className="input !w-auto" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Schedule date" />
            <button className="btn-primary" onClick={() => { setEditing(null); setForm({ ...blank(), date }); setOpen(true); }}><Plus className="h-4 w-4" /> Add activity</button>
          </>
        }
      />

      {items.length === 0 ? (
        <EmptyState title="Nothing scheduled" description={`No activities planned for ${date}. Add one to build your timeline.`} icon={<CalendarClock className="h-6 w-6" />} action={<button className="btn-primary" onClick={() => { setEditing(null); setForm({ ...blank(), date }); setOpen(true); }}><Plus className="h-4 w-4" /> Add activity</button>} />
      ) : (
        <div className="card-pad">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="section-title">{new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</h2><p className="muted mt-0.5">{items.length} activities · {items.filter((a) => a.completed).length} completed</p></div></div>
          <div className="relative pl-8 sm:pl-24">
            <div className="absolute bottom-4 left-[7px] top-3 w-px bg-ink-200 dark:bg-ink-700 sm:left-[83px]" />
            <div className="space-y-4">
              {items.map((activity) => (
                <div key={activity.id} className="relative">
                  <span className="absolute -left-[28px] top-5 h-4 w-4 rounded-full border-[3px] border-[var(--card-bg)] sm:-left-[84px]" style={{ backgroundColor: activity.color }} />
                  <span className="absolute -left-[84px] top-1 hidden text-xs font-bold tabular-nums text-[var(--muted)] sm:block">{formatTime(activity.start_time, fmt)}</span>
                  <div className={`group rounded-2xl border p-4 transition hover:shadow-soft ${activity.completed ? 'opacity-70' : ''}`} style={{ borderColor: 'var(--border)' }}>
                    <div className="flex flex-wrap items-start gap-3">
                      <button className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${activity.completed ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-ink-300 dark:border-ink-600'}`} onClick={() => void toggleComplete(activity)} aria-label={activity.completed ? 'Mark incomplete' : 'Mark complete'}>{activity.completed && <Check className="h-3.5 w-3.5" />}</button>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2"><h3 className={`font-bold text-[var(--text)] ${activity.completed ? 'line-through' : ''}`}>{activity.title}</h3><Badge color={activity.color}>{activity.category}</Badge></div>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]"><Clock3 className="h-3.5 w-3.5" /> {formatTime(activity.start_time, fmt)} – {formatTime(activity.end_time, fmt)} <span className="text-ink-300 dark:text-ink-600">•</span> {durationLabel(activity.start_time, activity.end_time)}</p>
                        {activity.description && <p className="mt-2 text-sm text-[var(--muted)]">{activity.description}</p>}
                        <p className="mt-2 text-xs font-semibold text-navy-600 sm:hidden dark:text-navy-300">{formatTime(activity.start_time, fmt)}</p>
                      </div>
                      <div className="flex gap-1 opacity-100 sm:opacity-0 sm:transition sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                        <button className="btn-ghost !p-2" onClick={() => openEdit(activity)} aria-label={`Edit ${activity.title}`}><Pencil className="h-4 w-4" /></button>
                        <button className="btn-ghost !p-2 text-rose-500" onClick={() => setDeleting(activity)} aria-label={`Delete ${activity.title}`}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit activity' : 'New activity'}
        footer={<><button className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" disabled={busy} form="activity-form" type="submit">{busy ? 'Saving…' : editing ? 'Save changes' : 'Add activity'}</button></>}
      >
        <form id="activity-form" className="space-y-4" onSubmit={(e) => void submit(e)} noValidate>
          <Field label="Title" required error={errors.title}><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Team standup" autoFocus /></Field>
          <Field label="Description" error={errors.description}><textarea className="input min-h-20 resize-y" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Add details (optional)" /></Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Date" required error={errors.date}><input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Start time" required error={errors.start_time}><input type="time" className="input" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} /></Field>
            <Field label="End time" required error={errors.end_time}><input type="time" className="input" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} /></Field>
          </div>
          {conflicts.length > 0 && (
            <div className="flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200" role="alert">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div><p className="font-bold">Overlapping activity detected</p><p className="mt-0.5 text-xs">This time slot conflicts with: {conflicts.map((c) => c.title).join(', ')}. You can still save it.</p></div>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Category"><select className="input" value={form.category} onChange={(e) => { const category = e.target.value as Category; setForm({ ...form, category, color: CATEGORY_COLORS[category] }); }}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Color"><div className="flex flex-wrap gap-2 pt-1.5">{Object.entries(CATEGORY_COLORS).map(([name, color]) => <button key={name} type="button" onClick={() => setForm({ ...form, color })} className={`h-7 w-7 rounded-full border-2 transition ${form.color === color ? 'scale-110 border-[var(--text)]' : 'border-transparent'}`} style={{ backgroundColor: color }} aria-label={`${name} color`} title={name} />)}</div></Field>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-[var(--text)]"><input type="checkbox" className="h-4 w-4" checked={form.completed} onChange={(e) => setForm({ ...form, completed: e.target.checked })} /> Mark as completed</label>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} title="Delete activity?" message={`“${deleting?.title ?? ''}” will be permanently removed from your schedule.`} onCancel={() => setDeleting(null)} onConfirm={async () => { if (!deleting) return; try { await remove('activities', deleting.id); toast('Activity deleted.'); } catch (e) { toast(e instanceof Error ? e.message : 'Delete failed.', 'error'); } setDeleting(null); }} />
    </div>
  );
}
