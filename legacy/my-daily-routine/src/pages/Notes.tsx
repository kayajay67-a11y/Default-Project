import { useMemo, useState, type FormEvent } from 'react';
import { NotebookPen, Pencil, Pin, Plus, Search, Trash2 } from 'lucide-react';
import type { Category, Note } from '../types';
import { CATEGORIES, NOTE_COLORS } from '../types';
import { useData } from '../hooks/useData';
import { useToast } from '../hooks/useToast';
import { useNewRequest } from '../hooks/useNewRequest';
import { formatShortDate } from '../lib/date';
import { hasErrors, required } from '../lib/validation';
import { Badge, ConfirmDialog, EmptyState, Field, Modal, PageHeader, useBusy } from '../components/ui';

const blank = () => ({ title: '', content: '', category: 'Personal' as Category, pinned: false, color: NOTE_COLORS[0] });

export function Notes() {
  const { data, create, update, remove } = useData();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | Category>('all');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [form, setForm] = useState(blank());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useBusy();
  const [deleting, setDeleting] = useState<Note | null>(null);

  useNewRequest(() => { setEditing(null); setForm(blank()); setOpen(true); });

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.notes
      .filter((n) => category === 'all' || n.category === category)
      .filter((n) => !term || `${n.title} ${n.content}`.toLowerCase().includes(term))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated_at.localeCompare(a.updated_at));
  }, [data.notes, search, category]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next = { title: required(form.title, 'Title') };
    setErrors(next);
    if (hasErrors(next)) return;
    setBusy(true);
    try {
      if (editing) { await update('notes', editing.id, form); toast('Note updated.'); }
      else { await create('notes', form); toast('Note saved.'); }
      setOpen(false);
    } catch (error) { toast(error instanceof Error ? error.message : 'Could not save note.', 'error'); }
    finally { setBusy(false); }
  };

  const togglePin = async (note: Note) => {
    try { await update('notes', note.id, { pinned: !note.pinned }); toast(note.pinned ? 'Note unpinned.' : 'Note pinned.'); }
    catch (error) { toast(error instanceof Error ? error.message : 'Could not update note.', 'error'); }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Notes & Journal" subtitle={`${data.notes.length} notes · ${data.notes.filter((n) => n.pinned).length} pinned`} actions={<button className="btn-primary" onClick={() => { setEditing(null); setForm(blank()); setOpen(true); }}><Plus className="h-4 w-4" /> New note</button>} />

      <div className="card-pad mb-5 !p-3 sm:!p-4">
        <div className="flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-ink-400" /><input className="input pl-9" placeholder="Search notes…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search notes" /></div><select className="input sm:w-52" value={category} onChange={(e) => setCategory(e.target.value as 'all' | Category)} aria-label="Filter notes by category"><option value="all">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
      </div>

      {visible.length === 0 ? (
        <EmptyState title={search || category !== 'all' ? 'No matching notes' : 'Your notebook is empty'} description={search ? 'Try another search term or category.' : 'Capture an idea, a journal entry or anything worth remembering.'} icon={<NotebookPen className="h-6 w-6" />} action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Write a note</button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((note) => (
            <div key={note.id} className="card group flex animate-fade-in flex-col !rounded-xl !p-4" style={{ borderTop: `3px solid ${note.color}` }}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="truncate font-bold text-[var(--text)]">{note.title}</h3>{note.pinned && <Pin className="h-3.5 w-3.5 shrink-0 fill-amber-500 text-amber-500" />}</div><p className="mt-1 text-[11px] font-medium text-[var(--muted)]">{formatShortDate(note.created_at)}</p></div>
                <div className="flex gap-0.5 opacity-100 sm:opacity-0 sm:transition sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <button className="btn-ghost !p-1.5" onClick={() => void togglePin(note)} aria-label={note.pinned ? 'Unpin note' : 'Pin note'}><Pin className="h-3.5 w-3.5" /></button>
                  <button className="btn-ghost !p-1.5" onClick={() => { setEditing(note); setForm({ ...note }); setOpen(true); }} aria-label={`Edit ${note.title}`}><Pencil className="h-3.5 w-3.5" /></button>
                  <button className="btn-ghost !p-1.5 text-rose-500" onClick={() => setDeleting(note)} aria-label={`Delete ${note.title}`}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
              <p className="mt-3 line-clamp-5 flex-1 whitespace-pre-wrap text-sm leading-relaxed text-[var(--muted)]">{note.content || 'No content yet.'}</p>
              <div className="mt-4"><Badge color={note.color}>{note.category}</Badge></div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit note' : 'New note'} size="lg" footer={<><button className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" type="submit" form="note-form" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Save note'}</button></>}>
        <form id="note-form" className="space-y-4" onSubmit={(e) => void submit(e)} noValidate>
          <Field label="Title" required error={errors.title}><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Note title" autoFocus /></Field>
          <Field label="Content"><textarea className="input min-h-52 resize-y leading-relaxed" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Write anything…" /></Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Category"><select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Color"><div className="flex flex-wrap gap-2 pt-1.5">{NOTE_COLORS.map((color) => <button key={color} type="button" onClick={() => setForm({ ...form, color })} className={`h-7 w-7 rounded-full border-2 ${form.color === color ? 'scale-110 border-[var(--text)]' : 'border-transparent'}`} style={{ backgroundColor: color }} aria-label={`Color ${color}`} />)}</div></Field>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} /> Pin this note to the top</label>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} title="Delete note?" message={`“${deleting?.title ?? ''}” will be permanently removed.`} onCancel={() => setDeleting(null)} onConfirm={async () => { if (!deleting) return; try { await remove('notes', deleting.id); toast('Note deleted.'); } catch (e) { toast(e instanceof Error ? e.message : 'Delete failed.', 'error'); } setDeleting(null); }} />
    </div>
  );
}
