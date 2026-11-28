/* Pages: habits, reminders, notes, analytics and settings. */
window.MDR = window.MDR || {};
(function (MDR) {
  'use strict';
  MDR.pages = MDR.pages || {};
  const U = MDR.util, UI = MDR.ui, A = MDR.analytics, V = MDR.validation;
  const C = MDR.constants;
  const state = () => MDR.state;
  const data = () => MDR.state.data;
  const profile = () => MDR.state.profile || {};
  const esc = U.escapeHtml;
  const icon = UI.icon;
  const ps = (key, defaults) => { if (!MDR.pageState[key]) MDR.pageState[key] = { ...defaults }; return MDR.pageState[key]; };
  const today = () => U.localDate();
  const timeFormat = () => profile().time_format || '24h';

  function head(title, subtitle, actions = '') {
    return `<div class="page-head"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>${actions ? `<div class="row row-wrap">${actions}</div>` : ''}</div>`;
  }
  function newButton(label, action = 'new') {
    return `<button class=\"btn btn-primary\" data-${action}>${icon('plus', 16)} ${esc(label)}</button>`;
  }
  async function removeRecord(table, id, label) {
    UI.confirm(`Delete ${label}?`, 'This cannot be undone.', async () => {
      await MDR.store.remove(table, id);
      await MDR.refresh();
      UI.toast(`${label} deleted.`);
    }, { confirmLabel: 'Delete' });
  }
  async function saveProfilePatch(patch) {
    await MDR.auth.updateProfile(state().user, patch);
    await MDR.refresh();
  }
  function categoryOptions() { return C.CATEGORIES; }
  function colorChoices(name, colors, selected) {
    return `<div class=\"choice-grid\">${colors.map((color, index) => `
      <label class=\"choice swatch-choice ${color === selected ? 'active' : ''}\" title=\"${esc(color)}\">
        <input type=\"radio\" name=\"${esc(name)}\" value=\"${esc(color)}\" ${color === selected ? 'checked' : ''}>
        <span style=\"background:${esc(color)}\"></span><span class=\"tiny muted\">${index + 1}</span>
      </label>`).join('')}</div>`;
  }
  function iconChoices(selected) {
    const icons = ['📚', '🏃', '🧘', '💧', '🧠', '😴', '💪', '🎯'];
    return `<div class=\"choice-grid\">${icons.map((value) => `
      <label class=\"choice ${value === selected ? 'active' : ''}\">
        <input type=\"radio\" name=\"icon\" value=\"${esc(value)}\" ${value === selected ? 'checked' : ''}>
        <span style=\"font-size:20px\">${esc(value)}</span>
      </label>`).join('')}</div>`;
  }
  function dateFromReminder(iso) {
    if (!iso) return { date: today(), time: '09:00' };
    const value = new Date(iso);
    if (Number.isNaN(value.getTime())) return { date: today(), time: '09:00' };
    return { date: U.localDate(value), time: U.localTime(value) };
  }

  /* ------------------------------------------------------------------ habits */
  MDR.pages.habits = {
    render() {
      const p = ps('habits', { selected: null, month: today().slice(0, 7) });
      const active = (data().habits || []).filter((h) => !h.archived);
      const selected = (data().habits || []).find((h) => h.id === p.selected && !h.archived) || active[0] || null;
      if (p.selected !== (selected?.id || null)) p.selected = selected?.id || null;
      const [year, month] = p.month.split('-').map(Number);
      const todayISO = today();
      const completions = data().habit_completions || [];
      const todayDone = active.filter((h) => completions.some((c) => c.habit_id === h.id && c.date === todayISO)).length;
      const longest = Math.max(0, ...active.map((h) => A.habitStreak(h.id, completions, todayISO)));
      const monthRows = selected ? A.habitMonthly(selected.id, completions, year, month - 1) : [];
      const doneThisMonth = monthRows.filter((row) => row.done).length;
      const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7;
      return `${head('Habits', `${active.length} active habits · build consistency one day at a time.`, newButton('New habit', 'new-habit'))}
        <div class=\"stack\">
          <div class=\"grid grid-3\">
            ${[['Active habits', active.length, 'target'], ['Today’s check-ins', `${todayDone}/${active.length}`, 'checkCircle'], ['Longest streak', `${longest}d`, 'sparkles']]
              .map(([label, value, ico]) => `<div class=\"card stat-card\"><div class=\"row between\"><span class=\"stat-label\">${esc(label)}</span><span class=\"stat-icon\" style=\"background:var(--navy-100);color:var(--navy-600)\">${icon(ico, 17)}</span></div><div class=\"stat-value\">${value}</div></div>`).join('')}
          </div>
          <div class=\"grid grid-2\">
            <div class=\"card card-pad\"><div class=\"card-head\"><h2>Your habits</h2></div>
              ${active.length ? `<div class=\"list\">${active.map((habit) => {
                const done = completions.some((c) => c.habit_id === habit.id && c.date === todayISO);
                const streak = A.habitStreak(habit.id, completions, todayISO);
                return `<div class=\"list-item ${selected && selected.id === habit.id ? 'selected-item' : ''}\" data-habit-select=\"${esc(habit.id)}\">
                  <button class=\"tick ${done ? 'done' : ''}\" data-habit-today=\"${esc(habit.id)}\" aria-label=\"Check in today\">${icon('check', 13)}</button>
                  <span class=\"habit-icon\" style=\"background:${esc(habit.color)}22\">${esc(habit.icon || '🎯')}</span>
                  <div class=\"item-main\"><div class=\"item-title\">${esc(habit.name)}</div><div class=\"item-meta\"><span class=\"badge\">🔥 ${streak} day streak</span><span class=\"small muted\">Weekly target ${U.clamp(habit.weekly_target, 1, 7)}/7</span></div></div>
                  <button class=\"btn-icon\" data-habit-edit=\"${esc(habit.id)}\" aria-label=\"Edit\">${icon('edit', 15)}</button>
                  <button class=\"btn-icon\" data-habit-delete=\"${esc(habit.id)}\" aria-label=\"Delete\">${icon('trash', 15)}</button>
                </div>`;
              }).join('')}</div>` : UI.empty('No habits yet', 'Create a habit and start showing up for yourself.', `<button class=\"btn btn-primary\" data-new-habit>${icon('plus', 15)} New habit</button>`)}
            </div>
            <div class=\"card card-pad\">
              ${selected ? `<div class=\"card-head\"><div><h2>${esc(selected.name)}</h2><div class=\"small muted\">${esc(selected.description || 'No description')}</div></div><button class=\"btn-icon\" data-habit-edit=\"${esc(selected.id)}\" aria-label=\"Edit\">${icon('edit', 15)}</button></div>
                <div class=\"toolbar between\"><button class=\"btn-icon\" data-habit-month-prev aria-label=\"Previous month\">${icon('chevronLeft', 16)}</button>
                  <strong>${esc(U.parseDateOnly(`${p.month}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }))}</strong>
                  <button class=\"btn-icon\" data-habit-month-next aria-label=\"Next month\">${icon('chevronRight', 16)}</button></div>
                <div class=\"habit-calendar\"><div class=\"habit-weekdays\">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<span>${d}</span>`).join('')}</div>
                  <div class=\"habit-grid\">${Array.from({ length: firstWeekday }, () => '<span></span>').join('')}${monthRows.map((row) => `
                    <button class=\"habit-cell ${row.done ? 'done' : ''} ${row.date === todayISO ? 'today' : ''}\" data-habit-date=\"${esc(row.date)}\" title=\"${esc(row.date)}\">${row.day}</button>`).join('')}</div></div>
                <div class=\"divider\"></div>
                <div class=\"row between\"><span class=\"muted small\">Completed this month</span><strong>${doneThisMonth}/${monthRows.length}</strong></div>
                <div class=\"row between mt-1\"><span class=\"muted small\">Current streak</span><strong>${A.habitStreak(selected.id, completions, todayISO)} days</strong></div>
                <div class=\"progress mt-2\"><span style=\"width:${U.percent(doneThisMonth, monthRows.length)}%\"></span></div>`
              : UI.empty('Select a habit', 'Your habit calendar will appear here.')}
            </div>
          </div>
        </div>`;
    },
    openCreate(habit) {
      const editing = Boolean(habit);
      const form = habit || { name: '', description: '', icon: '🎯', color: C.NOTE_COLORS[0], weekly_target: 3, archived: false };
      UI.formModal({
        title: editing ? 'Edit habit' : 'New habit', submitLabel: editing ? 'Save changes' : 'Create habit',
        body: `${UI.field('Habit name *', UI.input('name', form.name, 'text', 'maxlength=\"120\" required'), { full: true })}
          ${UI.field('Description', UI.textarea('description', form.description, 3), { full: true })}
          ${UI.field('Icon', iconChoices(form.icon), { full: true })}
          ${UI.field('Color', colorChoices('color', C.NOTE_COLORS, form.color), { full: true })}
          ${UI.field('Weekly target', UI.input('weekly_target', form.weekly_target, 'number', 'min=\"1\" max=\"7\"'))}
          ${UI.checkbox('archived', 'Archive habit', form.archived)}`,
        onSubmit: async (values) => {
          const error = V.required(values.name, 'Habit name') || V.maxLength(values.name, 120, 'Habit name');
          if (error) throw new Error(error);
          const payload = {
            name: values.name.trim(), description: values.description || '', icon: values.icon || '🎯',
            color: values.color || C.NOTE_COLORS[0], weekly_target: U.clamp(values.weekly_target, 1, 7), archived: Boolean(values.archived),
          };
          if (editing) await MDR.store.update('habits', habit.id, payload);
          else await MDR.store.create('habits', payload);
          if (!editing || payload.archived) MDR.pageState.habits.selected = null;
          await MDR.refresh();
          UI.toast(editing ? 'Habit updated.' : 'Habit created.');
        },
      });
    },
    async toggleCompletion(habitId, date) {
      const existing = (data().habit_completions || []).find((c) => c.habit_id === habitId && c.date === date);
      if (existing) await MDR.store.remove('habit_completions', existing.id);
      else await MDR.store.create('habit_completions', { habit_id: habitId, date });
      await MDR.refresh();
    },
    mount(root) {
      root.querySelectorAll('[data-new-habit]').forEach((b) => b.addEventListener('click', () => MDR.pages.habits.openCreate()));
      root.querySelectorAll('[data-habit-select]').forEach((node) => node.addEventListener('click', (event) => {
        if (event.target.closest('button')) return;
        MDR.pageState.habits.selected = node.dataset.habitSelect; MDR.emit('mdr:render');
      }));
      root.querySelectorAll('[data-habit-today]').forEach((b) => b.addEventListener('click', () => MDR.pages.habits.toggleCompletion(b.dataset.habitToday, today())));
      root.querySelectorAll('[data-habit-date]').forEach((b) => b.addEventListener('click', () => {
        const habit = (data().habits || []).find((h) => h.id === MDR.pageState.habits.selected);
        if (habit) MDR.pages.habits.toggleCompletion(habit.id, b.dataset.habitDate);
      }));
      root.querySelectorAll('[data-habit-edit]').forEach((b) => b.addEventListener('click', () => {
        MDR.pages.habits.openCreate((data().habits || []).find((h) => h.id === b.dataset.habitEdit));
      }));
      root.querySelectorAll('[data-habit-delete]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.habitDelete;
        UI.confirm('Delete habit?', 'This also removes all of this habit’s check-ins.', async () => {
          await Promise.all((data().habit_completions || []).filter((c) => c.habit_id === id).map((c) => MDR.store.remove('habit_completions', c.id)));
          await MDR.store.remove('habits', id);
          MDR.pageState.habits.selected = null;
          await MDR.refresh();
          UI.toast('Habit deleted.');
        }, { confirmLabel: 'Delete' });
      }));
      root.querySelector('[data-habit-month-prev]')?.addEventListener('click', () => {
        MDR.pageState.habits.month = U.addMonthsISO(`${MDR.pageState.habits.month}-01`, -1).slice(0, 7); MDR.emit('mdr:render');
      });
      root.querySelector('[data-habit-month-next]')?.addEventListener('click', () => {
        MDR.pageState.habits.month = U.addMonthsISO(`${MDR.pageState.habits.month}-01`, 1).slice(0, 7); MDR.emit('mdr:render');
      });
    },
  };

  /* --------------------------------------------------------------- reminders */
  MDR.pages.reminders = {
    render() {
      const p = ps('reminders', { tab: 'upcoming' });
      const reminders = data().reminders || [];
      const notifications = data().notifications || [];
      const upcoming = U.sortBy(reminders.filter((r) => r.enabled), (r) => r.remind_at);
      const disabled = reminders.filter((r) => !r.enabled);
      const permission = MDR.notifications.permission();
      const permissionText = permission === 'granted' ? 'Browser notifications are enabled.'
        : permission === 'denied' ? 'Browser notifications are blocked in your browser settings.'
          : permission === 'unsupported' ? 'This browser does not support desktop notifications.'
            : 'Browser notifications are not enabled yet.';
      return `${head('Reminders', 'Never miss an important moment or overdue task.', newButton('New reminder', 'new-reminder'))}
        <div class=\"stack\">
          <div class=\"card card-pad\"><div class=\"row between row-wrap\">\n            <div><div class=\"bold\">${icon('bellRing', 16)} ${esc(permissionText)}</div><div class=\"small muted mt-1\">In-app alerts work while the app is open; browser alerts need permission.</div></div>
            <div class=\"row row-wrap\">${UI.checkbox('notifications_enabled', 'In-app alerts', Boolean(profile().notifications_enabled), 'data-profile-toggle=\"notifications_enabled\"')}
              ${permission !== 'granted' && permission !== 'unsupported' ? `<button class=\"btn btn-secondary\" data-enable-browser>${icon('bell', 15)} Enable browser alerts</button>` : ''}
              <button class=\"btn btn-secondary\" data-nav=\"settings\">Manage preferences</button></div>
          </div></div>
          <div class=\"card card-pad\">
            <div class=\"tabs\"><button class=\"tab ${p.tab === 'upcoming' ? 'active' : ''}\" data-rem-tab=\"upcoming\">Upcoming (${upcoming.length})</button>
              <button class=\"tab ${p.tab === 'history' ? 'active' : ''}\" data-rem-tab=\"history\">History (${notifications.length})</button></div>
            <div class=\"mt-3\">
              ${p.tab === 'upcoming' ? (upcoming.length ? `<div class=\"list\">${upcoming.map((reminder) => `<div class=\"list-item\">
                <span class=\"badge ${esc(reminder.category)}\"><span class=\"tiny\">${esc(reminder.category)}</span></span>
                <div class=\"item-main\"><div class=\"item-title\">${esc(reminder.title)}</div><div class=\"item-meta\"><span>${esc(U.formatRelative(reminder.remind_at, timeFormat()))}</span>${reminder.message ? `<span class=\"truncate\">${esc(reminder.message)}</span>` : ''}${reminder.notified_at ? '<span class=\"badge done\">Sent</span>' : ''}</div></div>
                <label class=\"switch\" title=\"Active\"><input type=\"checkbox\" data-rem-toggle=\"${esc(reminder.id)}\" ${reminder.enabled ? 'checked' : ''}><span></span></label>
                <button class=\"btn-icon\" data-rem-edit=\"${esc(reminder.id)}\" aria-label=\"Edit\">${icon('edit', 15)}</button>
                <button class=\"btn-icon\" data-rem-delete=\"${esc(reminder.id)}\" aria-label=\"Delete\">${icon('trash', 15)}</button>
              </div>`).join('')}</div>` : UI.empty('No upcoming reminders', 'Create a reminder to get a timely nudge.')) : (notifications.length ? `<div class=\"row between\"><span class=\"muted small\">${notifications.filter((n) => !n.read).length} unread</span><button class=\"btn btn-secondary\" data-mark-all-read>Mark all read</button></div>
                <div class=\"list mt-2\">${notifications.map((item) => `<div class=\"list-item ${item.read ? '' : 'unread-item'}\"><span class=\"badge ${item.type === 'overdue' ? 'overdue' : item.type === 'reminder' ? 'medium' : ''}\">${esc(item.type)}</span>
                  <div class=\"item-main\"><div class=\"item-title\">${esc(item.title)}</div><div class=\"item-meta\"><span>${esc(item.body)}</span><span>${esc(U.formatRelative(item.created_at, timeFormat()))}</span></div></div>
                  ${item.read ? '' : `<button class=\"btn-icon\" data-mark-read=\"${esc(item.id)}\" aria-label=\"Mark read\">${icon('check', 15)}</button>`}</div>`).join('')}</div>`
                : UI.empty('No alerts yet', 'Reminders and overdue tasks will appear here.'))}
              ${p.tab === 'history' && disabled.length ? `<div class=\"success-banner mt-3\">${icon('info', 16)}<span>${disabled.length} disabled reminder${disabled.length > 1 ? 's' : ''} hidden from Upcoming. Edit a reminder to re-enable it.</span></div>` : ''}
            </div>
          </div>
        </div>`;
    },
    openCreate(reminder) {
      const editing = Boolean(reminder);
      const initial = reminder ? dateFromReminder(reminder.remind_at) : { date: today(), time: '09:00' };
      const reference = reminder?.reference_id && reminder.reference_type !== 'custom'
        ? `${reminder.reference_type}:${reminder.reference_id}` : 'custom';
      const form = reminder ? {
        title: reminder.title, message: reminder.message, ...initial, category: reminder.category, reference,
      } : { title: '', message: '', ...initial, category: 'Personal', reference: 'custom' };
      const references = [
        { value: 'custom', label: 'None (custom reminder)' },
        ...(data().tasks || []).map((task) => ({ value: `task:${task.id}`, label: `Task: ${task.title}` })),
        ...(data().activities || []).map((activity) => ({ value: `activity:${activity.id}`, label: `Activity: ${activity.title}` })),
      ];
      UI.formModal({
        title: editing ? 'Edit reminder' : 'New reminder', submitLabel: editing ? 'Save changes' : 'Create reminder',
        body: `${UI.field('Title *', UI.input('title', form.title, 'text', 'maxlength=\"120\" required'), { full: true })}
          ${UI.field('Message', UI.textarea('message', form.message, 3, 'maxlength=\"500\"'), { full: true })}
          ${UI.field('Date *', UI.input('date', form.date, 'date', 'required'))}
          ${UI.field('Time', UI.input('time', form.time, 'time'))}
          ${UI.field('Category', UI.select('category', categoryOptions(), form.category))}
          ${UI.field('Link to', UI.select('reference', references, reference), { full: true, hint: 'Choose a task or activity to pre-fill its date and time.' })}`,
        onOpen: (formNode) => {
          const applyReference = () => {
            const value = formNode.querySelector('[name="reference"]').value;
            if (!value || value === 'custom') return;
            const [type, id] = value.split(':');
            const source = type === 'task' ? (data().tasks || []).find((t) => t.id === id) : (data().activities || []).find((a) => a.id === id);
            if (!source) return;
            if (type === 'task') {
              formNode.querySelector('[name="date"]').value = source.due_date || today();
              formNode.querySelector('[name="time"]').value = source.due_time || '09:00';
            } else {
              formNode.querySelector('[name="date"]').value = source.date;
              formNode.querySelector('[name="time"]').value = source.start_time || '09:00';
            }
          };
          formNode.querySelector('[name="reference"]').addEventListener('change', applyReference);
        },
        onSubmit: async (values) => {
          const dateError = !U.isValidDate(values.date) ? 'Choose a valid date.' : '';
          const timeError = values.time && !U.isValidTime(values.time) ? 'Choose a valid time.' : '';
          if (dateError || timeError) throw new Error(dateError || timeError);
          const remindAt = U.combineDateTime(values.date, values.time || '09:00');
          const errors = V.reminderErrors({ title: values.title, message: values.message, remind_at: remindAt?.toISOString() });
          if (V.hasErrors(errors)) throw new Error(Object.values(errors).find(Boolean));
          const [type, id] = String(values.reference || 'custom').split(':');
          const referenceType = type === 'task' || type === 'activity' ? type : 'custom';
          const payload = {
            title: values.title.trim(), message: values.message || '', remind_at: remindAt.toISOString(),
            category: values.category, reference_type: referenceType, reference_id: referenceType === 'custom' ? null : id,
            enabled: true, notified_at: null,
          };
          if (editing) await MDR.store.update('reminders', reminder.id, payload);
          else await MDR.store.create('reminders', payload);
          await MDR.refresh();
          UI.toast(editing ? 'Reminder updated.' : 'Reminder created.');
        },
      });
    },
    mount(root) {
      root.querySelectorAll('[data-rem-tab]').forEach((b) => b.addEventListener('click', () => { MDR.pageState.reminders.tab = b.dataset.remTab; MDR.emit('mdr:render'); }));
      root.querySelectorAll('[data-new-reminder]').forEach((b) => b.addEventListener('click', () => MDR.pages.reminders.openCreate()));
      root.querySelector('[data-nav="settings"]')?.addEventListener('click', () => MDR.navigate('settings'));
      root.querySelector('[data-enable-browser]')?.addEventListener('click', async () => {
        const permission = await MDR.notifications.request();
        if (permission === 'granted') await saveProfilePatch({ browser_notifications: true });
        UI.toast(permission === 'granted' ? 'Browser alerts enabled.' : 'Browser alerts were not enabled.', permission === 'granted' ? 'success' : 'error');
      });
      root.querySelector('[data-profile-toggle="notifications_enabled"]')?.addEventListener('change', (event) => saveProfilePatch({ notifications_enabled: event.target.checked }));
      root.querySelectorAll('[data-rem-toggle]').forEach((box) => box.addEventListener('change', async () => {
        await MDR.store.update('reminders', box.dataset.remToggle, { enabled: box.checked }); await MDR.refresh();
      }));
      root.querySelectorAll('[data-rem-edit]').forEach((b) => b.addEventListener('click', () => MDR.pages.reminders.openCreate((data().reminders || []).find((r) => r.id === b.dataset.remEdit))));
      root.querySelectorAll('[data-rem-delete]').forEach((b) => b.addEventListener('click', () => removeRecord('reminders', b.dataset.remDelete, 'Reminder')));
      root.querySelectorAll('[data-mark-read]').forEach((b) => b.addEventListener('click', async () => { await MDR.store.markRead(b.dataset.markRead); await MDR.refresh(); }));
      root.querySelector('[data-mark-all-read]')?.addEventListener('click', async () => { await MDR.store.markAllRead(); await MDR.refresh(); UI.toast('All notifications marked as read.'); });
    },
  };

  /* -------------------------------------------------------------------- notes */
  MDR.pages.notes = {
    renderList() {
      const p = ps('notes', { search: '', category: 'all' });
      const query = p.search.trim().toLowerCase();
      let notes = [...(data().notes || [])];
      if (p.category !== 'all') notes = notes.filter((note) => note.category === p.category);
      if (query) notes = notes.filter((note) => `${note.title} ${note.content}`.toLowerCase().includes(query));
      notes.sort((a, b) => (Number(b.pinned) - Number(a.pinned)) || String(b.updated_at || b.created_at).localeCompare(String(a.updated_at || a.created_at)));
      if (!notes.length) return UI.empty('No notes found', 'Create a note to capture an idea.', `<button class=\"btn btn-primary\" data-new-note>${icon('plus', 15)} New note</button>`);
      return `<div class=\"grid grid-3\">${notes.map((note) => `<article class=\"card note-card\" style=\"--note-color:${esc(note.color || C.NOTE_COLORS[0])}\">
        <div class=\"note-top\"><span class=\"note-stripe\"></span><span class=\"badge\">${esc(note.category)}</span>${note.pinned ? `<span class=\"badge medium\">${icon('pin', 12)} Pinned</span>` : ''}</div>
        <h3>${esc(note.title)}</h3><p class=\"small muted note-preview\">${esc(note.content || 'No content yet.')}</p>
        <div class=\"row between\"><span class=\"tiny muted\">${esc(U.formatShortDate(note.created_at || today()))}</span>
          <div class=\"row\"><button class=\"btn-icon\" data-note-pin=\"${esc(note.id)}\" aria-label=\"Pin note\">${icon('pin', 14)}</button>
            <button class=\"btn-icon\" data-note-edit=\"${esc(note.id)}\" aria-label=\"Edit\">${icon('edit', 14)}</button>
            <button class=\"btn-icon\" data-note-delete=\"${esc(note.id)}\" aria-label=\"Delete\">${icon('trash', 14)}</button></div>
        </div></article>`).join('')}</div>`;
    },
    render() {
      const p = ps('notes', { search: '', category: 'all' });
      const notes = data().notes || [];
      return `${head('Notes', `${notes.length} note${notes.length === 1 ? '' : 's'} · ${notes.filter((n) => n.pinned).length} pinned`, newButton('New note', 'new-note'))}
        <div class=\"card card-pad\"><div class=\"toolbar\">
          <input class=\"input grow\" data-note-search placeholder=\"Search notes\" value=\"${esc(p.search)}\">
          ${UI.select('note-category', [{ value: 'all', label: 'All categories' }, ...categoryOptions()], p.category).replace('<select ', '<select data-note-category ')}
        </div><div data-note-list>${MDR.pages.notes.renderList()}</div></div>`;
    },
    openCreate(note) {
      const editing = Boolean(note);
      const form = note || { title: '', content: '', category: 'Personal', color: C.NOTE_COLORS[0], pinned: false };
      UI.formModal({
        title: editing ? 'Edit note' : 'New note', submitLabel: editing ? 'Save changes' : 'Create note',
        body: `${UI.field('Title *', UI.input('title', form.title, 'text', 'maxlength=\"120\" required'), { full: true })}
          ${UI.field('Content', UI.textarea('content', form.content, 7, 'maxlength=\"5000\"'), { full: true })}
          ${UI.field('Category', UI.select('category', categoryOptions(), form.category))}
          ${UI.field('Color', colorChoices('color', C.NOTE_COLORS, form.color), { full: true })}
          ${UI.checkbox('pinned', 'Pin to top', form.pinned)}`,
        onSubmit: async (values) => {
          const error = V.required(values.title, 'Title') || V.maxLength(values.title, 120, 'Title');
          if (error) throw new Error(error);
          const payload = { title: values.title.trim(), content: values.content || '', category: values.category, color: values.color || C.NOTE_COLORS[0], pinned: Boolean(values.pinned) };
          if (editing) await MDR.store.update('notes', note.id, payload);
          else await MDR.store.create('notes', payload);
          await MDR.refresh();
          UI.toast(editing ? 'Note updated.' : 'Note created.');
        },
      });
    },
    attachListListeners(root) {
      root.querySelectorAll('[data-new-note]').forEach((b) => b.addEventListener('click', () => MDR.pages.notes.openCreate()));
      root.querySelectorAll('[data-note-pin]').forEach((b) => b.addEventListener('click', async () => {
        const note = (data().notes || []).find((n) => n.id === b.dataset.notePin);
        if (note) { await MDR.store.update('notes', note.id, { pinned: !note.pinned }); await MDR.refresh(); }
      }));
      root.querySelectorAll('[data-note-edit]').forEach((b) => b.addEventListener('click', () => MDR.pages.notes.openCreate((data().notes || []).find((n) => n.id === b.dataset.noteEdit))));
      root.querySelectorAll('[data-note-delete]').forEach((b) => b.addEventListener('click', () => removeRecord('notes', b.dataset.noteDelete, 'Note')));
    },
    mount(root) {
      const p = ps('notes', { search: '', category: 'all' });
      MDR.pages.notes.attachListListeners(root);
      root.querySelector('[data-note-search]')?.addEventListener('input', (event) => {
        p.search = event.target.value;
        root.querySelector('[data-note-list]').innerHTML = MDR.pages.notes.renderList();
        MDR.pages.notes.attachListListeners(root);
      });
      root.querySelector('[data-note-category]')?.addEventListener('change', (event) => {
        p.category = event.target.value;
        root.querySelector('[data-note-list]').innerHTML = MDR.pages.notes.renderList();
        MDR.pages.notes.attachListListeners(root);
      });
    },
  };

  /* ---------------------------------------------------------------- analytics */
  MDR.pages.analytics = {
    render() {
      const d = data();
      if (!(d.tasks || []).length && !(d.habits || []).length) {
        return `${head('Analytics', 'Insights from your real activity.')}${UI.empty('Nothing to analyze yet', 'Add tasks or habits to unlock charts and progress stats.', `<button class=\"btn btn-primary\" data-nav=\"tasks\">Create a task</button>`)}`;
      }
      const p = ps('analytics', { monthOffset: 0, habitId: null });
      const todayISO = today();
      const target = U.addMonthsISO(todayISO, -p.monthOffset);
      const year = Number(target.slice(0, 4)), month = Number(target.slice(5, 7)) - 1;
      const taskStats = A.taskStats(d.tasks, todayISO);
      const habitRate = A.habitCompletionRate(d.habits, d.habit_completions, 30, todayISO);
      const activeHabits = (d.habits || []).filter((h) => !h.archived);
      const selectedHabit = activeHabits.find((h) => h.id === p.habitId) || activeHabits[0] || null;
      if (p.habitId !== (selectedHabit?.id || null)) p.habitId = selectedHabit?.id || null;
      const habitMonth = selectedHabit ? A.habitMonthly(selectedHabit.id, d.habit_completions, year, month) : [];
      const monthRows = A.monthlyProductivity(d.tasks, year, month);
      const categories = A.categoryDistribution(d.tasks).map((row) => ({ ...row, color: C.CATEGORY_COLORS[row.name] || '#64748b' }));
      const weekly = A.weeklyCompletion(d.tasks, 8, todayISO);
      const streak = selectedHabit ? A.habitStreak(selectedHabit.id, d.habit_completions, todayISO) : 0;
      const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
      return `${head('Analytics', 'Progress, patterns and consistency across your routine.', `<div class=\"row\"><button class=\"btn-icon\" data-month-prev aria-label=\"Previous month\">${icon('chevronLeft', 16)}</button><strong>${esc(new Date(year, month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }))}</strong><button class=\"btn-icon\" data-month-next aria-label=\"Next month\" ${p.monthOffset === 0 ? 'disabled' : ''}>${icon('chevronRight', 16)}</button></div>`)}
        <div class=\"stack\">
          <div class=\"grid grid-4\">
            ${[['Completion rate', `${taskStats.overall}%`, 'checkCircle'], ['Pending / overdue', `${taskStats.pending} / ${taskStats.overdue}`, 'clock'],
              ['Activities', `${(d.activities || []).length} total`, 'calendar'], ['Habit consistency', `${A.habitCompletionRate(d.habits, d.habit_completions, 30, todayISO).percentage}%`, 'sparkles']]
              .map(([label, value, ico]) => `<div class=\"card stat-card\"><div class=\"row between\"><span class=\"stat-label\">${esc(label)}</span><span class=\"stat-icon\" style=\"background:var(--navy-100);color:var(--navy-600)\">${icon(ico, 17)}</span></div><div class=\"stat-value\">${esc(value)}</div></div>`).join('')}
          </div>
          <div class=\"grid grid-2\">
            <div class=\"card card-pad\"><div class=\"card-head\"><h2>Daily productivity</h2><span class=\"badge\">14 days</span></div>${UI.barChart(A.dailyProductivity(d.tasks, 14, todayISO), { title: 'Daily productivity' })}</div>
            <div class=\"card card-pad\"><div class=\"card-head\"><h2>Weekly completion</h2><span class=\"badge\">8 weeks</span></div>${UI.stackedBarChart(weekly, [{ key: 'completed', label: 'Completed', color: 'var(--green)' }, { key: 'pending', label: 'Pending', color: 'var(--amber)' }], { title: 'Weekly completion' })}</div>
          </div>
          <div class=\"grid grid-2\">
            <div class=\"card card-pad\"><div class=\"card-head\"><h2>Monthly productivity</h2><span class=\"badge\">${esc(new Date(year, month, 1).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }))}</span></div>${UI.lineChart(monthRows, { title: 'Monthly productivity' })}</div>
            <div class=\"card card-pad\"><div class=\"card-head\"><h2>Task status</h2></div>${UI.pieChart([{ name: 'Completed', value: taskStats.completed, color: '#16a34a' }, { name: 'Pending', value: taskStats.pending, color: '#d97706' }], { title: 'Task status', centerLabel: 'tasks' })}</div>
          </div>
          <div class=\"grid grid-2\">
            <div class=\"card card-pad\"><div class=\"card-head\"><h2>Categories</h2></div>${UI.pieChart(categories, { title: 'Category distribution', centerLabel: 'tasks' })}</div>
            <div class=\"card card-pad\"><div class=\"card-head\"><h2>Habit consistency</h2><span class=\"badge\">30 days</span></div>
              ${selectedHabit ? `<div class=\"row between row-wrap\"><div>${UI.select('habit-select', activeHabits.map((h) => ({ value: h.id, label: h.name })), selectedHabit.id).replace('<select ', '<select data-habit-select ')}</div><span class=\"badge\">🔥 ${streak}d streak</span></div>
                <div class=\"mt-2\">${UI.radialChart(habitRate.percentage, 'All habits')}</div>
                <div class=\"habit-calendar mt-3\"><div class=\"habit-weekdays\">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day) => `<span>${day}</span>`).join('')}</div>
                  <div class=\"habit-grid\">${Array.from({ length: firstWeekday }, () => '<span></span>').join('')}${habitMonth.map((row) => `<span class=\"heat-cell ${row.done ? 'heat-4' : ''}\" title=\"${esc(row.date)}\">${row.day}</span>`).join('')}</div></div>
                <p class=\"center muted small mt-2\">${habitRate.done}/${habitRate.possible} check-ins across ${habitRate.active.length} active habits in the last 30 days.</p>`
              : UI.empty('No active habits', 'Create a habit to track consistency.')}
            </div>
          </div>
        </div>`;
    },
    mount(root) {
      const p = ps('analytics', { monthOffset: 0, habitId: null });
      root.querySelector('[data-nav="tasks"]')?.addEventListener('click', () => MDR.navigate('tasks'));
      root.querySelector('[data-month-prev]')?.addEventListener('click', () => { p.monthOffset += 1; MDR.emit('mdr:render'); });
      root.querySelector('[data-month-next]')?.addEventListener('click', () => { p.monthOffset = Math.max(0, p.monthOffset - 1); MDR.emit('mdr:render'); });
      root.querySelector('[data-habit-select]')?.addEventListener('change', (event) => { p.habitId = event.target.value; MDR.emit('mdr:render'); });
    },
  };

  /* ----------------------------------------------------------------- settings */
  MDR.pages.settings = {
    render() {
      const p = profile();
      const avatar = p.avatar_url || '';
      const initials = (p.full_name || p.email || '?').split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
      const permission = MDR.notifications.permission();
      return `${head('Settings', `Manage your profile, preferences and data · ${MDR.store.mode} mode`)}
        <div class=\"stack\">
          <div class=\"grid grid-2\">
            <div class=\"card card-pad\"><div class=\"card-head\"><h2>Profile</h2></div>
              ${UI.banner(state().message)}
              <form class=\"stack\" data-profile-form>
                <div class=\"row\"><div class=\"avatar-preview\">${avatar ? `<img src=\"${esc(avatar)}\" alt=\"Profile picture\">` : `<span>${esc(initials)}</span>`}</div>
                  <div><label class=\"btn btn-secondary\">${icon('upload', 15)} Upload picture<input type=\"file\" accept=\"image/*\" data-avatar-file hidden></label>
                    <div class=\"tiny muted mt-1\">Max 1.5 MB. Remember to save.</div></div></div>
                ${UI.field('Full name', UI.input('full_name', p.full_name || '', 'text', 'maxlength=\"80\"'), { full: true })}
                ${UI.field('Email', UI.input('email', p.email || '', 'email', 'disabled'), { full: true })}
                ${UI.field('Picture URL', UI.input('avatar_url', avatar, 'url', 'placeholder=\"https://…\"'), { full: true })}
                <input type=\"hidden\" name=\"avatar_data\" value=\"${esc(avatar)}\">
                <button class=\"btn btn-primary\" type=\"submit\">Save profile</button>
              </form>
            </div>
            <div class=\"card card-pad\"><div class=\"card-head\"><h2>Appearance</h2></div>
              <p class=\"small muted\">Choose how My Daily Routine looks on this device.</p>
              <div class=\"segmented\" data-theme-buttons>
                ${[['light', 'Light', 'sun'], ['dark', 'Dark', 'moon'], ['system', 'System', 'monitor']]
                  .map(([value, label, ico]) => `<button class=\"${(p.theme || 'system') === value ? 'active' : ''}\" data-theme-choice=\"${value}\">${icon(ico, 15)} ${label}</button>`).join('')}
              </div>
              <div class=\"divider\"></div>
              <div class=\"card-head\"><h2>Preferences</h2></div>
              <form class=\"stack\" data-prefs-form>
                <div class=\"field\"><label>Time format</label><div class=\"segmented\">
                  <button type=\"button\" class=\"${p.time_format === '24h' ? 'active' : ''}\" data-time-format=\"24h\">24h</button>
                  <button type=\"button\" class=\"${p.time_format === '12h' ? 'active' : ''}\" data-time-format=\"12h\">12h</button></div></div>
                <div class=\"field\"><label>Week starts on</label><div class=\"segmented\">
                  <button type=\"button\" class=\"${p.week_start === 'monday' ? 'active' : ''}\" data-week-start=\"monday\">Monday</button>
                  <button type=\"button\" class=\"${p.week_start === 'sunday' ? 'active' : ''}\" data-week-start=\"sunday\">Sunday</button></div></div>
                ${UI.checkbox('notifications_enabled', 'In-app alerts', Boolean(p.notifications_enabled))}
                ${UI.checkbox('browser_notifications', 'Browser notifications', Boolean(p.browser_notifications))}
                ${UI.checkbox('due_alerts_enabled', 'Overdue task alerts', Boolean(p.due_alerts_enabled))}
                ${UI.field('Reminder lead time (minutes)', UI.input('reminder_lead_minutes', p.reminder_lead_minutes ?? 10, 'number', 'min=\"0\" max=\"120\"'), { full: true })}
                <div class=\"row row-wrap\"><button class=\"btn btn-secondary\" type=\"submit\">Save preferences</button>
                  <button class=\"btn btn-secondary\" type=\"button\" data-test-notification>${icon('bell', 15)} Send test notification</button></div>
                <div class=\"tiny muted\">Browser permission: ${esc(permission)}</div>
              </form>
            </div>
          </div>
          <div class=\"grid grid-2\">
            <div class=\"card card-pad\"><div class=\"card-head\"><h2>Data</h2></div>
              <p class=\"small muted\">Export a JSON backup of your tasks, activities, habits, reminders, notes and notifications.</p>
              <button class=\"btn btn-secondary\" data-export>${icon('download', 15)} Export JSON</button>
              <div class=\"divider\"></div>
              <div class=\"card-head\"><h2>Change password</h2></div>
              <form class=\"stack\" data-password-form>
                ${UI.field('Current password', UI.input('current', '', 'password', 'autocomplete=\"current-password\" required'), { full: true })}
                ${UI.field('New password', UI.input('next', '', 'password', 'autocomplete=\"new-password\" required'), { hint: 'At least 8 characters.', full: true })}
                <button class=\"btn btn-primary\" type=\"submit\">Update password</button>
              </form>
            </div>
            <div class=\"card card-pad\"><div class=\"card-head\"><h2>How alerts work</h2></div>
              <div class=\"row\"><span class=\"stat-icon\" style=\"background:var(--navy-100);color:var(--navy-600)\">${icon('clock', 17)}</span><div><div class=\"bold\">Foreground reminder checks</div><div class=\"small muted\">Reminders and overdue tasks are checked every 20 seconds while the app is open or in a visible tab.</div></div></div>
              <div class=\"row mt-3\"><span class=\"stat-icon\" style=\"background:var(--navy-100);color:var(--navy-600)\">${icon(MDR.store.mode === 'local' ? 'shield' : 'sparkles', 17)}</span><div><div class=\"bold\">${MDR.store.mode === 'local' ? 'Local mode' : 'Supabase mode'}</div><div class=\"small muted\">${MDR.store.mode === 'local'
                ? 'Data stays in this browser. Clearing site data removes it, so export a backup regularly.'
                : 'Data syncs through Supabase with row-level security. A service-role key is never used in the browser.'}</div></div></div>
              <div class=\"divider\"></div>
              <button class=\"btn btn-danger\" data-sign-out>${icon('logout', 15)} Sign out</button>
            </div>
          </div>
        </div>`;
    },
    mount(root) {
      root.querySelector('[name="avatar_url"]')?.addEventListener('input', (event) => {
        const form = root.querySelector('[data-profile-form]');
        const hidden = form?.querySelector('[name="avatar_data"]');
        if (hidden) hidden.value = event.target.value;
        const preview = form?.querySelector('.avatar-preview');
        if (preview && event.target.value) preview.innerHTML = `<img src="${esc(event.target.value)}" alt="Profile picture">`;
      });
      root.querySelector('[data-profile-form]')?.addEventListener('submit', async (event) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget));
        state().message = '';
        try {
          const patch = { full_name: values.full_name?.trim() || (p.email || '').split('@')[0], avatar_url: values.avatar_data || null };
          await saveProfilePatch(patch);
          state().message = 'Profile saved.'; MDR.emit('mdr:render'); UI.toast('Profile saved.');
        } catch (error) { state().message = error.message || 'Could not save profile.'; MDR.emit('mdr:render'); }
      });
      root.querySelector('[data-avatar-file]')?.addEventListener('change', (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (file.size > 1500000) { UI.toast('Picture must be smaller than 1.5 MB.', 'error'); return; }
        const reader = new FileReader();
        reader.onload = () => {
          const form = root.querySelector('[data-profile-form]');
          form.querySelector('[name="avatar_data"]').value = String(reader.result);
          form.querySelector('[name="avatar_url"]').value = String(reader.result).slice(0, 60) + '…';
          const preview = form.querySelector('.avatar-preview');
          if (preview) preview.innerHTML = `<img src="${esc(String(reader.result))}" alt="Profile picture">`;
        };
        reader.readAsDataURL(file);
      });
      root.querySelectorAll('[data-theme-choice]').forEach((b) => b.addEventListener('click', () => saveProfilePatch({ theme: b.dataset.themeChoice })));
      root.querySelectorAll('[data-time-format]').forEach((b) => b.addEventListener('click', () => saveProfilePatch({ time_format: b.dataset.timeFormat })));
      root.querySelectorAll('[data-week-start]').forEach((b) => b.addEventListener('click', () => saveProfilePatch({ week_start: b.dataset.weekStart })));
      root.querySelector('[data-prefs-form]')?.addEventListener('submit', async (event) => {
        event.preventDefault();
        const values = {};
        new FormData(event.currentTarget).forEach((value, key) => { values[key] = value; });
        event.currentTarget.querySelectorAll('input[type="checkbox"]').forEach((box) => { values[box.name] = box.checked; });
        try {
          await saveProfilePatch({
            notifications_enabled: Boolean(values.notifications_enabled),
            browser_notifications: Boolean(values.browser_notifications),
            due_alerts_enabled: Boolean(values.due_alerts_enabled),
            reminder_lead_minutes: U.clamp(values.reminder_lead_minutes, 0, 120),
          });
          UI.toast('Preferences saved.');
        } catch (error) { UI.toast(error.message || 'Could not save preferences.', 'error'); }
      });
      root.querySelector('[data-test-notification]')?.addEventListener('click', async () => {
        await MDR.store.notify({ title: 'Test notification', body: 'Your notification system is working.', type: 'system', reference_id: null, dedupe_key: `test-${Date.now()}` });
        await MDR.notifications.show('Test notification', 'Your browser notifications are working.', `test-${Date.now()}`);
        await MDR.refresh();
        UI.toast('Test notification sent.');
      });
      root.querySelector('[data-export]')?.addEventListener('click', () => {
        const blob = new Blob([A.exportData(MDR.state.data)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url; link.download = `my-daily-routine-${today()}.json`;
        document.body.appendChild(link); link.click(); link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      root.querySelector('[data-password-form]')?.addEventListener('submit', async (event) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget));
        state().message = '';
        try {
          const error = V.password(values.next);
          if (error) throw new Error(error);
          await MDR.auth.updatePassword(values.next, values.current);
          event.currentTarget.reset();
          state().message = 'Password updated.'; MDR.emit('mdr:render'); UI.toast('Password updated.');
        } catch (error) { state().message = error.message || 'Could not update password.'; MDR.emit('mdr:render'); }
      });
      root.querySelector('[data-sign-out]')?.addEventListener('click', () => UI.confirm('Sign out?', 'You will need to sign in again to see your data.', async () => {
        await MDR.auth.signOut();
        await MDR.refresh();
        window.location.hash = '#/';
      }, { confirmLabel: 'Sign out' }));
    },
  };
})(window.MDR);
