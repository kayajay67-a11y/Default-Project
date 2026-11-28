import { useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, Check, CheckSquare2, Pencil, Plus, Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import type { Category, Priority, Task } from '../types';
import { CATEGORIES, CATEGORY_COLORS, PRIORITIES } from '../types';
import { useData } from '../hooks/useData';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useNewRequest } from '../hooks/useNewRequest';
import { hasErrors, taskErrors } from '../lib/validation';
import { formatTime, localDate } from '../lib/date';
import { Badge, ConfirmDialog, EmptyState, Field, Modal, PageHeader, SegmentedControl, useBusy } from '../components/ui';

type View = 'all' | 'today' | 'upcoming' | 'completed' | 'overdue';
type Sort = 'due' | 'priority' | 'created' | 'title';

const blank = (): { title: string; description: string; due_date: string; due_time: string; priority: Priority; category: Category; tags: string; completed: boolean } => ({
  title: '',
  description: '',
  due_date: localDate(),
  due_time: '',
  priority: 'medium',
  category: 'Personal',
  tags: '',
  completed: false,
});

const priorityColor: Record<Priority, string> = { high: '#e11d48', medium: '#f59e0b', low: '#10b981' };

export function Tasks() {
  const { data, create, update, remove } = useData();
  const { profile } = useAuth();
  const { toast } = useToast();
  const [view, setView] = useState<View>('all');
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState<'all' | Priority>('all');
  const [category, setCategory] = useState<'all' | Category>('all');
  const [sort, setSort] = useState<Sort>('due');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [form, setForm] = useState(blank());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useBusy();
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const today = localDate();
  const fmt = profile?.time_format ?? '24h';

  useNewRequest(() => { setEditing(null); setForm(blank()); setOpen(true); });

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    let list = data.tasks.filter((task) => {
      if (view === 'today' && task.due_date !== today) return false;
      if (view === 'upcoming' && (task.completed || !task.due_date || task.due_date <= today)) return false;
      if (view === 'completed' && !task.completed) return false;
      if (view === 'overdue' && (task.completed || !task.due_date || task.due_date >= today)) return false;
      if (priority !== 'all' && task.priority !== priority) return false;
      if (category !== 'all' && task.category !== category) return false;
      if (term && ![task.title, task.description, ...task.tags].join(' ').toLowerCase().includes(term)) return false;
      return true;
    });
    const rank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
    list = [...list].sort((a, b) => {
      if (sort === 'priority') return rank[a.priority] - rank[b.priority] || (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999');
      if (sort === 'created') return b.created_at.localeCompare(a.created_at);
      if (sort === 'title') return a.title.localeCompare(b.title);
      return (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') || (a.due_time ?? '').localeCompare(b.due_time ?? '');
    });
    return list;
  }, [data.tasks, view, search, priority, category, sort, today]);

  const openEdit = (task: Task) => {
    setEditing(task);
    setForm({ ...task, due_date: task.due_date ?? '', due_time: task.due_time ?? '', tags: task.tags.join(', ') });
    setErrors({});
    setOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next = taskErrors(form);
    setErrors(next);
    if (hasErrors(next)) return;
    setBusy(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        due_date: form.due_date || null,
        due_time: form.due_time || null,
        priority: form.priority,
        category: form.category,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        completed: form.completed,
      };
      if (editing) { await update('tasks', editing.id, payload); toast('Task updated.'); }
      else { await create('tasks', payload); toast('Task created.'); }
      setOpen(false);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save task.', 'error');
    } finally { setBusy(false); }
  };

  const toggle = async (task: Task) => {
    try { await update('tasks', task.id, { completed: !task.completed }); }
    catch (error) { toast(error instanceof Error ? error.message : 'Could not update task.', 'error'); }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Tasks" subtitle={`${data.tasks.filter((t) => !t.completed).length} open · ${data.tasks.filter((t) => t.completed).length} completed`} actions={<button className="btn-primary" onClick={() => { setEditing(null); setForm(blank()); setOpen(true); }}><Plus className="h-4 w-4" /> New task</button>} />

      <div className="card-pad mb-5 !p-3 sm:!p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SegmentedControl
            ariaLabel="Task views"
            value={view}
            onChange={setView}
            options={[
              { value: 'all', label: 'All Tasks' },
              { value: 'today', label: 'Today' },
              { value: 'upcoming', label: 'Upcoming' },
              { value: 'completed', label: 'Completed' },
              { value: 'overdue', label: 'Overdue' },
            ]}
          />
          <div className="flex flex-1 flex-wrap gap-2 lg:justify-end">
            <div className="relative min-w-48 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-ink-400" /><input className="input pl-9" placeholder="Search tasks…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search tasks" /></div>
            <button className={`btn-secondary ${showFilters ? '!border-navy-400 !text-navy-700' : ''}`} onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}><SlidersHorizontal className="h-4 w-4" /> Filters</button>
          </div>
        </div>
        {showFilters && (
          <div className="mt-3 grid gap-3 border-t pt-3 sm:grid-cols-3" style={{ borderColor: 'var(--border)' }}>
            <label><span className="label">Priority</span><select className="input" value={priority} onChange={(e) => setPriority(e.target.value as 'all' | Priority)}><option value="all">All priorities</option>{PRIORITIES.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}</select></label>
            <label><span className="label">Category</span><select className="input" value={category} onChange={(e) => setCategory(e.target.value as 'all' | Category)}><option value="all">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label><span className="label">Sort by</span><select className="input" value={sort} onChange={(e) => setSort(e.target.value as Sort)}><option value="due">Due date</option><option value="priority">Priority</option><option value="created">Newest first</option><option value="title">Title</option></select></label>
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <EmptyState title={search || priority !== 'all' || category !== 'all' ? 'No matching tasks' : 'Nothing here yet'} description={search ? 'Try a different search term or clear your filters.' : 'Create a task to start getting things done.'} icon={<CheckSquare2 className="h-6 w-6" />} action={<button className="btn-primary" onClick={() => { setEditing(null); setForm(blank()); setOpen(true); }}><Plus className="h-4 w-4" /> New task</button>} />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {visible.map((task) => {
            const overdue = !task.completed && task.due_date && task.due_date < today;
            return (
              <div key={task.id} className="card group animate-fade-in !rounded-xl !p-4">
                <div className="flex items-start gap-3">
                  <button className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${task.completed ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-ink-300 dark:border-ink-600'}`} onClick={() => void toggle(task)} aria-label={task.completed ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}>{task.completed && <Check className="h-3.5 w-3.5" />}</button>
                  <div className="min-w-0 flex-1">
                    <p className={`font-bold text-[var(--text)] ${task.completed ? 'line-through opacity-60' : ''}`}>{task.title}</p>
                    {task.description && <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">{task.description}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Badge color={priorityColor[task.priority]}>{task.priority}</Badge>
                      <Badge color={CATEGORY_COLORS[task.category]}>{task.category}</Badge>
                      {task.due_date && <span className={`inline-flex items-center gap-1 text-xs font-semibold ${overdue ? 'text-rose-500' : 'text-[var(--muted)]'}`}><CalendarDays className="h-3.5 w-3.5" /> {task.due_date === today ? 'Today' : new Date(`${task.due_date}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}{task.due_time ? ` · ${formatTime(task.due_time, fmt)}` : ''}</span>}
                      {overdue && <Badge color="#e11d48">Overdue</Badge>}
                    </div>
                    {task.tags.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{task.tags.map((tag) => <span key={tag} className="rounded-md bg-ink-100 px-2 py-0.5 text-[10px] font-semibold text-[var(--muted)] dark:bg-ink-800">#{tag}</span>)}</div>}
                  </div>
                  <div className="flex shrink-0 gap-1 opacity-100 sm:opacity-0 sm:transition sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                    <button className="btn-ghost !p-2" onClick={() => openEdit(task)} aria-label={`Edit ${task.title}`}><Pencil className="h-4 w-4" /></button>
                    <button className="btn-ghost !p-2 text-rose-500" onClick={() => setDeleting(task)} aria-label={`Delete ${task.title}`}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit task' : 'New task'} footer={<><button className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" type="submit" form="task-form" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create task'}</button></>}>
        <form id="task-form" className="space-y-4" onSubmit={(e) => void submit(e)} noValidate>
          <Field label="Title" required error={errors.title}><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="What needs to be done?" autoFocus /></Field>
          <Field label="Description" error={errors.description}><textarea className="input min-h-20 resize-y" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Add details (optional)" /></Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Due date" error={errors.due_date}><input type="date" className="input" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></Field>
            <Field label="Due time" error={errors.due_time}><input type="time" className="input" value={form.due_time} onChange={(e) => setForm({ ...form, due_time: e.target.value })} /></Field>
            <Field label="Priority"><select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>{PRIORITIES.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}</select></Field>
            <Field label="Category"><select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          </div>
          <Field label="Tags" hint="Separate multiple tags with commas."><input className="input" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="work, urgent, idea" /></Field>
          <label className="flex items-center gap-2 text-sm font-medium text-[var(--text)]"><input type="checkbox" className="h-4 w-4" checked={form.completed} onChange={(e) => setForm({ ...form, completed: e.target.checked })} /> Mark as completed</label>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} title="Delete task?" message={`“${deleting?.title ?? ''}” will be permanently removed.`} onCancel={() => setDeleting(null)} onConfirm={async () => { if (!deleting) return; try { await remove('tasks', deleting.id); toast('Task deleted.'); } catch (e) { toast(e instanceof Error ? e.message : 'Delete failed.', 'error'); } setDeleting(null); }} />
    </div>
  );
}
