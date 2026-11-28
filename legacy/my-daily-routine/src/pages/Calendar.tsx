import { useMemo, useState, type FormEvent } from 'react';
import { addMonths, addWeeks, format, isSameMonth } from 'date-fns';
import { CalendarDays, ChevronLeft, ChevronRight, ListTodo, Plus } from 'lucide-react';
import type { Category } from '../types';
import { CATEGORIES, CATEGORY_COLORS } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { useToast } from '../hooks/useToast';
import { localDate, rangeForMonth, rangeForWeek } from '../lib/date';
import { hasErrors, activityErrors, taskErrors } from '../lib/validation';
import { Badge, EmptyState, Field, Modal, PageHeader, SegmentedControl, useBusy } from '../components/ui';

type View = 'day' | 'week' | 'month';

export function CalendarPage() {
  const { profile } = useAuth();
  const { data, create } = useData();
  const { toast } = useToast();
  const [view, setView] = useState<View>('month');
  const [anchor, setAnchor] = useState(() => new Date());
  const [selected, setSelected] = useState(() => localDate());
  const [modal, setModal] = useState<'activity' | 'task' | null>(null);
  const [form, setForm] = useState({ title: '', date: localDate(), start_time: '09:00', end_time: '10:00', category: 'Personal' as Category });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useBusy();
  const weekStart = profile?.week_start ?? 'monday';
  const fmt = profile?.time_format ?? '24h';

  const monthDays = useMemo(() => rangeForMonth(anchor, weekStart), [anchor, weekStart]);
  const weekDays = useMemo(() => rangeForWeek(anchor, weekStart), [anchor, weekStart]);

  const activitiesOn = (date: string) =>
    data.activities.filter((a) => a.date === date).sort((a, b) => a.start_time.localeCompare(b.start_time));
  const tasksOn = (date: string) => data.tasks.filter((t) => t.due_date === date);

  const shift = (direction: 1 | -1) => {
    if (view === 'month') setAnchor((d) => addMonths(d, direction));
    else if (view === 'week') setAnchor((d) => addWeeks(d, direction));
    else {
      const next = new Date(`${selected}T00:00:00`);
      next.setDate(next.getDate() + direction);
      setSelected(localDate(next));
      setAnchor(next);
    }
  };

  const label = view === 'month' ? format(anchor, 'MMMM yyyy') : view === 'week' ? `${format(weekDays[0], 'MMM d')} – ${format(weekDays[6], 'MMM d, yyyy')}` : format(new Date(`${selected}T00:00:00`), 'EEEE, MMMM d, yyyy');

  const openModal = (type: 'activity' | 'task', date = selected) => {
    setForm({ title: '', date, start_time: '09:00', end_time: '10:00', category: 'Personal' });
    setErrors({});
    setModal(type);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next = modal === 'activity'
      ? activityErrors({ title: form.title, date: form.date, start_time: form.start_time, end_time: form.end_time })
      : taskErrors({ title: form.title, due_date: form.date });
    setErrors(next);
    if (hasErrors(next) || !modal) return;
    setBusy(true);
    try {
      if (modal === 'activity') {
        await create('activities', { ...form, description: '', color: CATEGORY_COLORS[form.category], completed: false });
        toast('Activity added from calendar.');
      } else {
        await create('tasks', { title: form.title, description: '', due_date: form.date, due_time: form.start_time, priority: 'medium', category: form.category, tags: [], completed: false });
        toast('Task added from calendar.');
      }
      setModal(null);
      setSelected(form.date);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save.', 'error');
    } finally { setBusy(false); }
  };

  const renderDay = (date: string, compact = false) => {
    const acts = activitiesOn(date);
    const tasks = tasksOn(date);
    return (
      <div className="mt-1.5 space-y-1">
        {acts.slice(0, compact ? 2 : 4).map((a) => (
          <div key={a.id} className="truncate rounded-md px-1.5 py-1 text-[10px] font-semibold" style={{ backgroundColor: `${a.color}1f`, color: a.color }} title={a.title}>
            {a.start_time} {a.title}
          </div>
        ))}
        {!compact && tasks.slice(0, 3).map((t) => (
          <div key={t.id} className="flex items-center gap-1 truncate rounded-md bg-ink-100 px-1.5 py-1 text-[10px] font-semibold text-[var(--muted)] dark:bg-ink-800">
            <ListTodo className="h-3 w-3 shrink-0" /> {t.title}
          </div>
        ))}
        {(acts.length > (compact ? 2 : 4) || (!compact && tasks.length > 3)) && <p className="pl-1 text-[10px] font-semibold text-[var(--muted)]">+ more</p>}
      </div>
    );
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Calendar"
        subtitle={`${data.activities.length} activities · ${data.tasks.length} tasks in your calendar`}
        actions={<><button className="btn-secondary" onClick={() => openModal('task')}><ListTodo className="h-4 w-4" /> Add task</button><button className="btn-primary" onClick={() => openModal('activity')}><Plus className="h-4 w-4" /> Add activity</button></>}
      />

      <div className="card-pad">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <button className="btn-secondary !p-2" onClick={() => shift(-1)} aria-label="Previous period"><ChevronLeft className="h-4 w-4" /></button>
            <button className="btn-secondary" onClick={() => { setAnchor(new Date()); setSelected(localDate()); }}>Today</button>
            <button className="btn-secondary !p-2" onClick={() => shift(1)} aria-label="Next period"><ChevronRight className="h-4 w-4" /></button>
            <h2 className="ml-2 text-lg font-bold tracking-tight text-[var(--text)]">{label}</h2>
          </div>
          <SegmentedControl ariaLabel="Calendar view" value={view} onChange={setView} options={[{ value: 'day', label: 'Daily' }, { value: 'week', label: 'Weekly' }, { value: 'month', label: 'Monthly' }]} />
        </div>

        {view === 'month' && (
          <div>
            <div className="mb-1 grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold uppercase tracking-wide text-[var(--muted)] sm:text-xs">
              {(weekStart === 'monday' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']).map((d) => <div key={d} className="py-2">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {monthDays.map((date) => {
                const iso = localDate(date);
                const isCurrent = isSameMonth(date, anchor);
                const isToday = iso === localDate();
                const isSelected = iso === selected;
                return (
                  <button key={iso} onClick={() => setSelected(iso)} onDoubleClick={() => openModal('activity', iso)} className={`min-h-20 rounded-xl border p-1.5 text-left transition sm:min-h-24 sm:p-2 ${isSelected ? 'border-navy-500 ring-2 ring-navy-500/20' : 'border-transparent hover:border-ink-200 dark:hover:border-ink-700'} ${!isCurrent ? 'opacity-40' : ''}`} style={{ backgroundColor: isSelected ? 'var(--card-bg)' : undefined }} aria-label={`Select ${iso}`}>
                    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${isToday ? 'bg-navy-700 text-white' : 'text-[var(--text)]'}`}>{date.getDate()}</span>
                    {renderDay(iso, true)}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-[var(--muted)]">Tip: double-click a date to add an activity.</p>
          </div>
        )}

        {view === 'week' && (
          <div className="grid gap-2 sm:grid-cols-7">
            {weekDays.map((date) => {
              const iso = localDate(date);
              return (
                <button key={iso} onClick={() => { setSelected(iso); setView('day'); }} className={`min-h-44 rounded-xl border p-2.5 text-left transition hover:shadow-soft ${iso === localDate() ? 'border-navy-400' : ''}`} style={{ borderColor: 'var(--border)' }}>
                  <div className="mb-2 flex items-center justify-between"><span className="text-xs font-bold text-[var(--muted)]">{format(date, 'EEE')}</span><span className={`text-sm font-extrabold ${iso === localDate() ? 'text-navy-600 dark:text-navy-300' : 'text-[var(--text)]'}`}>{date.getDate()}</span></div>
                  {renderDay(iso, true)}
                </button>
              );
            })}
          </div>
        )}

        {view === 'day' && (
          <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
            <div>
              <div className="mb-3 flex items-center justify-between"><h3 className="section-title">{format(new Date(`${selected}T00:00:00`), 'EEEE, MMMM d')}</h3><button className="btn-secondary !py-1.5 !text-xs" onClick={() => openModal('activity', selected)}><Plus className="h-3.5 w-3.5" /> Activity</button></div>
              {activitiesOn(selected).length === 0 && tasksOn(selected).length === 0 ? (
                <EmptyState title="Empty day" description="Add an activity or task for this date." icon={<CalendarDays className="h-6 w-6" />} />
              ) : (
                <div className="space-y-2">
                  {activitiesOn(selected).map((a) => (
                    <div key={a.id} className="flex items-center gap-3 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                      <div className="w-20 shrink-0 text-xs font-bold tabular-nums text-[var(--muted)]">{a.start_time}</div>
                      <div className="h-8 w-1 rounded-full" style={{ backgroundColor: a.color }} />
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-[var(--text)]">{a.title}</p><p className="text-xs text-[var(--muted)]">Until {a.end_time}</p></div>
                      <Badge color={a.color}>{a.category}</Badge>
                    </div>
                  ))}
                  {tasksOn(selected).map((t) => (
                    <div key={t.id} className="flex items-center gap-3 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                      <div className="w-20 shrink-0 text-xs font-bold tabular-nums text-[var(--muted)]">{t.due_time ?? '—'}</div>
                      <ListTodo className="h-4 w-4 shrink-0 text-navy-500" />
                      <div className="min-w-0 flex-1"><p className={`truncate text-sm font-bold text-[var(--text)] ${t.completed ? 'line-through opacity-60' : ''}`}>{t.title}</p><p className="text-xs text-[var(--muted)]">Task · {t.priority} priority</p></div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-2 rounded-2xl border p-4" style={{ borderColor: 'var(--border)' }}>
              <h3 className="section-title">Selected date</h3>
              <input type="date" className="input" value={selected} onChange={(e) => { setSelected(e.target.value); setAnchor(new Date(`${e.target.value}T00:00:00`)); }} />
              <p className="muted">{activitiesOn(selected).length} activities · {tasksOn(selected).length} tasks</p>
              <button className="btn-secondary w-full" onClick={() => openModal('activity', selected)}><Plus className="h-4 w-4" /> Add activity here</button>
              <button className="btn-secondary w-full" onClick={() => openModal('task', selected)}><Plus className="h-4 w-4" /> Add task here</button>
            </div>
          </div>
        )}
      </div>

      <Modal open={Boolean(modal)} onClose={() => setModal(null)} title={modal === 'task' ? 'New task on this date' : 'New activity on this date'} size="sm" footer={<><button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary" type="submit" form="calendar-form" disabled={busy}>{busy ? 'Saving…' : 'Add'}</button></>}>
        <form id="calendar-form" className="space-y-4" onSubmit={(e) => void submit(e)} noValidate>
          <Field label="Title" required error={errors.title}><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus /></Field>
          <Field label="Date" required error={errors.date}><input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={modal === 'task' ? 'Time' : 'Start'} error={errors.start_time}><input type="time" className="input" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} /></Field>
            {modal === 'activity' && <Field label="End" error={errors.end_time}><input type="time" className="input" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} /></Field>}
          </div>
          <Field label="Category"><select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <p className="text-xs text-[var(--muted)]">Times are displayed in {fmt === '24h' ? '24-hour' : '12-hour'} format.</p>
        </form>
      </Modal>
    </div>
  );
}
