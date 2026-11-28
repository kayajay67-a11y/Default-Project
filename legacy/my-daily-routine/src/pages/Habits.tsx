import { useMemo, useState, type FormEvent } from 'react';
import { addMonths, format, subMonths } from 'date-fns';
import { Check, ChevronLeft, ChevronRight, Flame, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import type { Habit } from '../types';
import { useData } from '../hooks/useData';
import { useToast } from '../hooks/useToast';
import { useNewRequest } from '../hooks/useNewRequest';
import { habitMonthly, habitStreak, habitWeekly } from '../lib/analytics';
import { localDate } from '../lib/date';
import { hasErrors, required } from '../lib/validation';
import { Badge, ConfirmDialog, EmptyState, Field, Modal, PageHeader, ProgressBar, useBusy } from '../components/ui';

const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
const ICONS = ['📚', '🏃', '🧘', '💧', '🧠', '😴', '💪', '🎯'];
const blank = () => ({ name: '', description: '', color: COLORS[0], icon: '🎯', weekly_target: 7, archived: false });

export function Habits() {
  const { data, create, update, remove } = useData();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [form, setForm] = useState(blank());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useBusy();
  const [deleting, setDeleting] = useState<Habit | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [month, setMonth] = useState(() => new Date());
  const today = localDate();

  useNewRequest(() => { setEditing(null); setForm(blank()); setOpen(true); });

  const habits = useMemo(() => data.habits.filter((h) => !h.archived), [data.habits]);
  const selected = habits.find((h) => h.id === selectedId) ?? habits[0] ?? null;
  const weekly = useMemo(() => habitWeekly(data.habits, data.habit_completions, today), [data.habits, data.habit_completions, today]);
  const monthGrid = useMemo(() => (selected ? habitMonthly(selected.id, data.habit_completions, month.getFullYear(), month.getMonth()) : []), [selected, data.habit_completions, month]);

  const isDone = (habitId: string, date: string) => data.habit_completions.some((c) => c.habit_id === habitId && c.date === date);

  const toggle = async (habit: Habit, date: string) => {
    const existing = data.habit_completions.find((c) => c.habit_id === habit.id && c.date === date);
    try {
      if (existing) await remove('habit_completions', existing.id);
      else await create('habit_completions', { habit_id: habit.id, date });
      toast(existing ? 'Check-in removed.' : `Great job! ${habit.name} checked in.`, existing ? 'info' : 'success');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update habit.', 'error');
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next = { name: required(form.name, 'Habit name') };
    setErrors(next);
    if (hasErrors(next)) return;
    setBusy(true);
    try {
      if (editing) { await update('habits', editing.id, form); toast('Habit updated.'); }
      else { await create('habits', form); toast('Habit created. Start your streak today!'); }
      setOpen(false);
    } catch (error) { toast(error instanceof Error ? error.message : 'Could not save habit.', 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Habits" subtitle="Build consistency one day at a time." actions={<button className="btn-primary" onClick={() => { setEditing(null); setForm(blank()); setOpen(true); }}><Plus className="h-4 w-4" /> New habit</button>} />

      {habits.length === 0 ? (
        <EmptyState title="No habits yet" description="Create a habit such as Reading, Exercise or Meditation and start tracking your streak." icon={<Target className="h-6 w-6" />} action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Create habit</button>} />
      ) : (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <div className="card-pad"><p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Active habits</p><p className="mt-2 text-3xl font-extrabold">{habits.length}</p></div>
            <div className="card-pad"><p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Today's check-ins</p><p className="mt-2 text-3xl font-extrabold">{habits.filter((h) => isDone(h.id, today)).length}<span className="text-lg text-[var(--muted)]">/{habits.length}</span></p></div>
            <div className="card-pad"><p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Longest streak</p><p className="mt-2 text-3xl font-extrabold">{Math.max(0, ...habits.map((h) => habitStreak(h.id, data.habit_completions, today)))} <span className="text-lg text-[var(--muted)]">days</span></p></div>
          </div>

          <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
            <div className="grid gap-3 sm:grid-cols-2">
              {habits.map((habit) => {
                const streak = habitStreak(habit.id, data.habit_completions, today);
                const weekDone = weekly.find((w) => w.date === today)?.done ?? 0;
                return (
                  <div key={habit.id} className={`card !rounded-xl !p-4 ${selected?.id === habit.id ? 'ring-2 ring-navy-500/30' : ''}`}>
                    <div className="flex items-start gap-3">
                      <button className="text-2xl leading-none" onClick={() => setSelectedId(habit.id)} aria-label={`View ${habit.name} details`}>{habit.icon}</button>
                      <div className="min-w-0 flex-1">
                        <button className="block truncate text-left font-bold text-[var(--text)]" onClick={() => setSelectedId(habit.id)}>{habit.name}</button>
                        <p className="mt-0.5 line-clamp-1 text-xs text-[var(--muted)]">{habit.description || 'No description'}</p>
                      </div>
                      <div className="flex gap-1">
                        <button className="btn-ghost !p-1.5" onClick={() => { setEditing(habit); setForm({ ...habit }); setErrors({}); setOpen(true); }} aria-label={`Edit ${habit.name}`}><Pencil className="h-3.5 w-3.5" /></button>
                        <button className="btn-ghost !p-1.5 text-rose-500" onClick={() => setDeleting(habit)} aria-label={`Delete ${habit.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <button className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${isDone(habit.id, today) ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-ink-100 text-[var(--muted)] dark:bg-ink-800'}`} onClick={() => void toggle(habit, today)}>
                        <span className={`flex h-4 w-4 items-center justify-center rounded border ${isDone(habit.id, today) ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-ink-300'}`}>{isDone(habit.id, today) && <Check className="h-3 w-3" />}</span>
                        {isDone(habit.id, today) ? 'Done today' : 'Mark today'}
                      </button>
                      <Badge color="#f59e0b"><Flame className="h-3 w-3" /> {streak}d</Badge>
                    </div>
                    <div className="mt-4">
                      <div className="mb-1.5 flex justify-between text-[10px] font-semibold text-[var(--muted)]"><span>Weekly target</span><span>{habit.weekly_target}/7 days</span></div>
                      <ProgressBar value={(weekDone / 7) * 100} color={habit.color} />
                    </div>
                  </div>
                );
              })}
            </div>

            {selected && (
              <div className="card-pad h-fit">
                <div className="flex items-center gap-3"><span className="text-2xl">{selected.icon}</span><div><h2 className="section-title">{selected.name}</h2><p className="muted mt-0.5">{selected.description || 'Track your daily consistency.'}</p></div></div>
                <div className="mt-5 flex items-center justify-between"><button className="btn-secondary !p-2" onClick={() => setMonth((m) => subMonths(m, 1))} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button><h3 className="font-bold">{format(month, 'MMMM yyyy')}</h3><button className="btn-secondary !p-2" onClick={() => setMonth((m) => addMonths(m, 1))} aria-label="Next month"><ChevronRight className="h-4 w-4" /></button></div>
                <div className="mt-4 grid grid-cols-7 gap-1 text-center">
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="pb-1 text-[10px] font-bold text-[var(--muted)]">{d}</span>)}
                  {monthGrid.map((cell) => {
                    const date = new Date(`${cell.date}T00:00:00`);
                    const offset = (date.getDay() + 6) % 7;
                    return (
                      <button key={cell.date} onClick={() => void toggle(selected, cell.date)} className={`flex aspect-square items-center justify-center rounded-lg text-xs font-semibold transition ${cell.done ? 'text-white' : 'bg-ink-100 text-[var(--muted)] hover:bg-ink-200 dark:bg-ink-800 dark:hover:bg-ink-700'} ${cell.date === today ? 'ring-2 ring-navy-500 ring-offset-1 ring-offset-[var(--card-bg)]' : ''}`} style={{ backgroundColor: cell.done ? selected.color : undefined, gridColumnStart: cell.day === 1 ? offset + 1 : undefined }} aria-label={`${cell.date}: ${cell.done ? 'completed' : 'not completed'}`}>
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-5 border-t pt-4" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center justify-between text-sm"><span className="text-[var(--muted)]">Completed this month</span><span className="font-bold">{monthGrid.filter((c) => c.done).length} days</span></div>
                  <div className="mt-2 flex items-center justify-between text-sm"><span className="text-[var(--muted)]">Current streak</span><span className="font-bold">{habitStreak(selected.id, data.habit_completions, today)} days</span></div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit habit' : 'New habit'} footer={<><button className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" type="submit" form="habit-form" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create habit'}</button></>}>
        <form id="habit-form" className="space-y-4" onSubmit={(e) => void submit(e)} noValidate>
          <Field label="Habit name" required error={errors.name}><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Reading" autoFocus /></Field>
          <Field label="Description"><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Why does this habit matter?" /></Field>
          <Field label="Icon"><div className="flex flex-wrap gap-2">{ICONS.map((icon) => <button key={icon} type="button" onClick={() => setForm({ ...form, icon })} className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl ${form.icon === icon ? 'bg-navy-100 ring-2 ring-navy-500 dark:bg-navy-900' : 'bg-ink-100 dark:bg-ink-800'}`} aria-label={`Icon ${icon}`}>{icon}</button>)}</div></Field>
          <Field label="Color"><div className="flex gap-2">{COLORS.map((color) => <button key={color} type="button" onClick={() => setForm({ ...form, color })} className={`h-8 w-8 rounded-full border-2 ${form.color === color ? 'scale-110 border-[var(--text)]' : 'border-transparent'}`} style={{ backgroundColor: color }} aria-label={`Color ${color}`} />)}</div></Field>
          <Field label="Weekly target" hint="Number of days per week you want to complete this habit."><input type="number" min={1} max={7} className="input" value={form.weekly_target} onChange={(e) => setForm({ ...form, weekly_target: Math.min(7, Math.max(1, Number(e.target.value))) })} /></Field>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4" checked={form.archived} onChange={(e) => setForm({ ...form, archived: e.target.checked })} /> Archive this habit</label>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} title="Delete habit?" message={`“${deleting?.name ?? ''}” and all its check-in history will be removed.`} onCancel={() => setDeleting(null)} onConfirm={async () => { if (!deleting) return; try { await Promise.all(data.habit_completions.filter((c) => c.habit_id === deleting.id).map((c) => remove('habit_completions', c.id))); await remove('habits', deleting.id); toast('Habit deleted.'); } catch (e) { toast(e instanceof Error ? e.message : 'Delete failed.', 'error'); } setDeleting(null); }} />
    </div>
  );
}
