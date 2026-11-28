/* Pages: auth, dashboard, schedule, tasks and calendar. */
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
  const categoryOptions = () => C.CATEGORIES;
  const priorityOptions = () => C.PRIORITIES.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));

  function head(title, subtitle, actions = '') {
    return `<div class="page-head"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>${actions ? `<div class="row row-wrap">${actions}</div>` : ''}</div>`;
  }
  function newButton(label, action = 'new') {
    return `<button class="btn btn-primary" data-${action}>${icon('plus', 16)} ${esc(label)}</button>`;
  }
  function priorityBadge(value) { return `<span class="badge ${esc(value)}">${esc(value)}</span>`; }
  function dueBadge(task) {
    if (task.completed) return '<span class="badge done">Done</span>';
    if (!task.due_date) return '<span class="badge">No due date</span>';
    if (task.due_date < today()) return `<span class="badge overdue">Overdue · ${esc(U.formatShortDate(task.due_date))}</span>`;
    if (task.due_date === today()) return '<span class="badge medium">Today</span>';
    return `<span class="badge">${esc(U.formatShortDate(task.due_date))}</span>`;
  }
  function itemActions(prefix, id) {
    return `<div class="row">
      <button class="btn-icon" data-${prefix}-edit="${esc(id)}" aria-label="Edit">${icon('edit', 15)}</button>
      <button class="btn-icon" data-${prefix}-delete="${esc(id)}" aria-label="Delete">${icon('trash', 15)}</button>
    </div>`;
  }
  async function removeRecord(table, id, label) {
    UI.confirm(`Delete ${label}?`, 'This cannot be undone.', async () => {
      await MDR.store.remove(table, id);
      await MDR.refresh();
      UI.toast(`${label} deleted.`);
    }, { confirmLabel: 'Delete' });
  }

  /* ------------------------------------------------------------------- auth */
  MDR.pages.auth = {
    render() {
      const mode = state().authMode;
      const local = MDR.store.mode === 'local';
      const titles = { login: ['Welcome back', 'Sign in to plan a focused, productive day.'], signup: ['Create your account', 'Start organizing your schedule, tasks and habits.'], forgot: ['Reset your password', 'We’ll help you get back into your account.'], reset: ['Choose a new password', 'Enter a strong new password for your account.'] };
      const [title, subtitle] = titles[mode] || titles.login;
      const showPassword = `<button class="btn-icon" type="button" data-toggle-password aria-label="Show password">${icon('eye', 16)}</button>`;
      let form = '';
      if (mode === 'login') form = `
        ${UI.field('Email address', UI.input('email', '', 'email', 'placeholder="you@example.com" autocomplete="email" required'), { full: true })}
        ${UI.field('Password', `<div class="row">${UI.input('password', '', 'password', 'placeholder="••••••••" autocomplete="current-password" required')}${showPassword}</div>`, { full: true })}
        <button class="btn btn-link" type="button" data-auth-mode="forgot">Forgot password?</button>
        <button class="btn btn-primary" type="submit">Sign in</button>
        <button class="btn btn-secondary" type="button" data-auth-mode="signup">Create an account →</button>`;
      if (mode === 'signup') form = `
        ${UI.field('Full name', UI.input('name', '', 'text', 'placeholder="Ada Lovelace" autocomplete="name" required'), { full: true })}
        ${UI.field('Email address', UI.input('email', '', 'email', 'placeholder="you@example.com" autocomplete="email" required'), { full: true })}
        ${UI.field('Password', `<div class="row">${UI.input('password', '', 'password', 'placeholder="At least 8 characters" autocomplete="new-password" required')}${showPassword}</div>`, { hint: 'At least 8 characters.', full: true })}
        ${UI.field('Confirm password', UI.input('confirm', '', 'password', 'placeholder="Repeat password" autocomplete="new-password" required'), { full: true })}
        <button class="btn btn-primary" type="submit">Create account</button>
        <button class="btn btn-secondary" type="button" data-auth-mode="login">← Back to sign in</button>`;
      if (mode === 'forgot') form = `
        ${UI.field('Email address', UI.input('email', '', 'email', 'placeholder="you@example.com" required'), { full: true })}
        ${local ? UI.field('New password (local mode)', UI.input('localNewPassword', '', 'password', 'placeholder="At least 8 characters" required'), { hint: 'Local accounts are reset directly in this browser.', full: true }) : ''}
        <button class="btn btn-primary" type="submit">${local ? 'Reset password' : 'Send reset link'}</button>
        <button class="btn btn-secondary" type="button" data-auth-mode="login">← Back to sign in</button>`;
      if (mode === 'reset') form = `
        ${UI.field('New password', `<div class="row">${UI.input('password', '', 'password', 'placeholder="At least 8 characters" autocomplete="new-password" required')}${showPassword}</div>`, { full: true })}
        ${UI.field('Confirm password', UI.input('confirm', '', 'password', 'placeholder="Repeat password" autocomplete="new-password" required'), { full: true })}
        <button class="btn btn-primary" type="submit">Update password</button>`;
      return `<div class="auth-page"><div class="auth-card card card-pad">
        <div class="auth-head"><div class="brand"><span class="brand-mark">${icon('calendar', 20)}</span><div><div class="brand-name">My Daily Routine</div><div class="brand-tag">Plan · Focus · Grow</div></div></div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>
        ${UI.banner(state().message)}
        <form class="stack" data-auth-form>${form}</form>
        <div class="auth-note">${local
          ? 'Local mode: the Supabase fields in config.js are blank, so accounts and data are stored securely in this browser. Add your project URL and anon key to enable cloud sync.'
          : 'Cloud mode: your data is protected by row-level security in Supabase.'}</div>
      </div></div>`;
    },
    mount(root) {
      root.querySelectorAll('[data-auth-mode]').forEach((button) => button.addEventListener('click', () => {
        state().authMode = button.dataset.authMode; state().message = ''; MDR.emit('mdr:render');
      }));
      root.querySelector('[data-toggle-password]')?.addEventListener('click', (event) => {
        const input = root.querySelector('input[name="password"]');
        const next = input.type === 'password' ? 'text' : 'password';
        input.type = next;
        event.currentTarget.innerHTML = icon(next === 'password' ? 'eye' : 'eyeOff', 16);
      });
      root.querySelector('[data-auth-form]')?.addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = Object.fromEntries(new FormData(form));
        const button = form.querySelector('[type="submit"]');
        button.disabled = true;
        state().message = '';
        try {
          const mode = state().authMode;
          if (mode === 'login') {
            await MDR.auth.signIn(values.email, values.password);
            await MDR.refresh();
            MDR.navigate('dashboard');
          } else if (mode === 'signup') {
            const nameError = V.required(values.name, 'Name') || V.maxLength(values.name, 60, 'Name');
            const emailError = V.email(values.email);
            const passError = V.password(values.password);
            const mismatch = values.password !== values.confirm ? 'Passwords do not match.' : '';
            const error = nameError || emailError || passError || mismatch;
            if (error) throw new Error(error);
            const result = await MDR.auth.signUp(values.email, values.password, values.name);
            if (result.needsConfirmation) {
              state().message = 'Account created. Check your email to confirm, then sign in.';
              state().authMode = 'login'; MDR.emit('mdr:render'); return;
            }
            await MDR.refresh(); MDR.navigate('dashboard');
          } else if (mode === 'forgot') {
            await MDR.auth.sendPasswordReset(values.email, values.localNewPassword);
            state().message = MDR.store.mode === 'local' ? 'Password reset. You can sign in now.' : 'Reset link sent. Check your email.';
            state().authMode = 'login'; MDR.emit('mdr:render');
          } else if (mode === 'reset') {
            const error = V.password(values.password) || (values.password !== values.confirm ? 'Passwords do not match.' : '');
            if (error) throw new Error(error);
            await MDR.auth.updatePassword(values.password);
            await MDR.refresh(); MDR.navigate('dashboard');
          }
        } catch (error) { state().message = error.message || 'Something went wrong.'; MDR.emit('mdr:render'); }
        finally { button.disabled = false; }
      });
    },
  };

  /* ---------------------------------------------------------------- dashboard */
  MDR.pages.dashboard = {
    render() {
      const d = data(), p = profile(), todayISO = today();
      const stats = A.taskStats(d.tasks, todayISO);
      const acts = A.activityStats(d.activities, todayISO);
      const habitRate = A.habitCompletionRate(d.habits, d.habit_completions, 7, todayISO);
      const streak = Math.max(0, ...(d.habits || []).filter((h) => !h.archived).map((h) => A.habitStreak(h.id, d.habit_completions, todayISO)));
      const greeting = new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening';
      const name = (p.full_name || p.email || 'there').split(' ')[0];
      const highPriority = d.tasks.filter((t) => !t.completed && t.priority === 'high').slice(0, 6);
      const upcoming = acts.upcoming.slice(0, 6);
      return `${head(`Good ${greeting}, ${esc(name)}!`, 'Here’s what your day looks like. Stay focused — you’ve got this.',
        `<button class="btn btn-secondary" data-nav="analytics">${icon('chart', 16)} View analytics</button>`)}
        <div class="stack">
          <div class="grid grid-4">
            ${[['Total tasks', stats.total, 'checklist'], ['Completed', stats.completed, 'checkCircle'], ['Pending', stats.pending, 'clock'], ['Day streak', `${streak}d`, 'sparkles']]
              .map(([label, value, ico]) => `<div class="card stat-card"><div class="row between"><span class="stat-label">${esc(label)}</span><span class="stat-icon" style="background:var(--navy-100);color:var(--navy-600)">${icon(ico, 17)}</span></div><div class="stat-value">${value}</div></div>`).join('')}
          </div>
          <div class="grid grid-2">
            <div class="card card-pad"><div class="card-head"><h2>Daily productivity</h2><span class="badge">14 days</span></div>${UI.barChart(A.dailyProductivity(d.tasks, 14, todayISO), { title: 'Daily productivity' })}</div>
            <div class="card card-pad"><div class="card-head"><h2>Today’s progress</h2><span class="badge">${stats.doneToday}/${stats.dueToday} tasks</span></div>${UI.radialChart(stats.productivity, 'Complete')}<p class="center muted small">${stats.dueToday ? `${stats.doneToday} of ${stats.dueToday} tasks due today are complete.` : 'No tasks due today.'}</p></div>
          </div>
          <div class="grid grid-2">
            <div class="card card-pad"><div class="card-head"><h2>Today’s schedule</h2><button class="btn btn-secondary" data-nav="schedule">Open schedule</button></div>
              ${acts.today.length ? `<div class="list">${acts.today.slice(0, 6).map((a) => `<div class="list-item"><span class="badge" style="border-color:${a.color};color:${a.color}">${esc(U.formatTime(a.start_time, timeFormat()))}</span><div class="item-main"><div class="item-title ${a.completed ? 'done' : ''}">${esc(a.title)}</div><div class="item-meta">${esc(a.category)} · ${esc(U.durationLabel(a.start_time, a.end_time))}</div></div></div>`).join('')}</div>` : UI.empty('No activities today', 'Plan a time block to structure your day.', `<button class="btn btn-primary" data-new-activity>${icon('plus', 15)} New activity</button>`)}
            </div>
            <div class="card card-pad"><div class="card-head"><h2>Upcoming</h2><button class="btn btn-secondary" data-nav="calendar">Open calendar</button></div>
              ${upcoming.length ? `<div class="list">${upcoming.map((a) => `<div class="list-item"><span class="badge">${esc(U.formatShortDate(a.date))}</span><div class="item-main"><div class="item-title">${esc(a.title)}</div><div class="item-meta">${esc(U.formatTime(a.start_time, timeFormat()))} · ${esc(a.category)}</div></div></div>`).join('')}</div>` : UI.empty('Nothing upcoming', 'Scheduled activities will show here.')}
            </div>
          </div>
          <div class="grid grid-2">
            <div class="card card-pad"><div class="card-head"><h2>Habit consistency</h2><span class="badge">7 days</span></div>${UI.radialChart(habitRate.percentage, 'Consistent')}<p class="center muted small">${habitRate.done}/${habitRate.possible} check-ins in the last 7 days.</p></div>
            <div class="card card-pad"><div class="card-head"><h2>Priority tasks</h2><button class="btn btn-secondary" data-nav="tasks">All tasks</button></div>
              ${highPriority.length ? `<div class="list">${highPriority.map((t) => `<div class="list-item"><span class="badge high">High</span><div class="item-main"><div class="item-title">${esc(t.title)}</div><div class="item-meta">${dueBadge(t)}</div></div></div>`).join('')}</div>` : UI.empty('No priority tasks', 'You’re all caught up on high-priority work.', `<button class="btn btn-primary" data-new-task>${icon('plus', 15)} New task</button>`)}
            </div>
          </div>
        </div>`;
    },
    mount(root) {
      const clock = root.querySelector('[data-clock]');
      if (clock) {
        const tick = () => { clock.textContent = U.formatClock(new Date(), timeFormat()); };
        tick(); MDR.addTimer(window.setInterval(tick, 1000));
      }
      root.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => MDR.navigate(b.dataset.nav)));
      root.querySelector('[data-new-task]')?.addEventListener('click', () => { MDR.navigate('tasks?new=1'); });
      root.querySelector('[data-new-activity]')?.addEventListener('click', () => { MDR.navigate('schedule?new=1'); });
    },
  };

  /* -------------------------------------------------------------------- tasks */
  MDR.pages.tasks = {
    renderRows(p, rows) {
      return `<div data-task-list>${rows.length ? `<div class="list">${rows.map((task) => `<div class="list-item">
        <button class="tick ${task.completed ? 'done' : ''}" data-task-toggle="${esc(task.id)}" aria-label="Toggle complete">${icon('check', 13)}</button>
        <div class="item-main"><div class="item-title ${task.completed ? 'done' : ''}">${esc(task.title)}</div>
          <div class="item-meta">${dueBadge(task)} ${priorityBadge(task.priority)} <span class="badge">${esc(task.category)}</span>${task.due_time ? `<span>${esc(U.formatTime(task.due_time, timeFormat()))}</span>` : ''}${(task.tags || []).map((tag) => `<span class="chip">#${esc(tag)}</span>`).join('')}</div>
          ${task.description ? `<div class="small muted mt-1">${esc(task.description)}</div>` : ''}
        </div>${itemActions('task', task.id)}</div>`).join('')}</div>` : UI.empty('Nothing here yet', 'Create a task to start tracking your day.', `<button class="btn btn-primary" data-new-task>${icon('plus', 15)} New task</button>`)}</div>`;
    },
    attachRowListeners(root) {
      root.querySelectorAll('[data-new-task]').forEach((b) => b.addEventListener('click', () => MDR.pages.tasks.openCreate()));
      root.querySelectorAll('[data-task-toggle]').forEach((b) => b.addEventListener('click', async () => {
        const task = data().tasks.find((t) => t.id === b.dataset.taskToggle);
        if (!task) return;
        await MDR.store.update('tasks', task.id, { completed: !task.completed, completed_at: !task.completed ? new Date().toISOString() : null });
        await MDR.refresh();
      }));
      root.querySelectorAll('[data-task-edit]').forEach((b) => b.addEventListener('click', () => MDR.pages.tasks.openCreate(data().tasks.find((t) => t.id === b.dataset.taskEdit))));
      root.querySelectorAll('[data-task-delete]').forEach((b) => b.addEventListener('click', () => removeRecord('tasks', b.dataset.taskDelete, 'Task')));
    },
    render() {
      const p = ps('tasks', { view: 'all', search: '', filtersOpen: false, priority: 'all', category: 'all', sort: 'due' });
      const todayISO = today();
      let rows = [...(data().tasks || [])];
      if (p.view === 'today') rows = rows.filter((t) => t.due_date === todayISO);
      if (p.view === 'upcoming') rows = rows.filter((t) => !t.completed && t.due_date && t.due_date > todayISO);
      if (p.view === 'completed') rows = rows.filter((t) => t.completed);
      if (p.view === 'overdue') rows = rows.filter((t) => !t.completed && t.due_date && t.due_date < todayISO);
      if (p.priority !== 'all') rows = rows.filter((t) => t.priority === p.priority);
      if (p.category !== 'all') rows = rows.filter((t) => t.category === p.category);
      const rank = { high: 0, medium: 1, low: 2 };
      if (p.sort === 'priority') rows.sort((a, b) => (rank[a.priority] - rank[b.priority]) || String(a.due_date || '9999').localeCompare(String(b.due_date || '9999')));
      else if (p.sort === 'title') rows.sort((a, b) => a.title.localeCompare(b.title));
      else if (p.sort === 'created') rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
      else rows.sort((a, b) => String(a.due_date || '9999').localeCompare(String(b.due_date || '9999')) || rank[a.priority] - rank[b.priority]);
      const query = p.search.trim().toLowerCase();
      const visibleRows = query ? rows.filter((t) => `${t.title} ${t.description || ''} ${(t.tags || []).join(' ')}`.toLowerCase().includes(query)) : rows;
      p.baseRows = rows;
      p.filtered = visibleRows;
      const views = [['all', 'All Tasks'], ['today', 'Today'], ['upcoming', 'Upcoming'], ['completed', 'Completed'], ['overdue', 'Overdue']];
      return `${head('Tasks', `${visibleRows.length} of ${(data().tasks || []).length} tasks shown`, newButton('New task', 'new-task'))}
        <div class="card card-pad">
          <div class="tabs">${views.map(([id, label]) => `<button class="tab ${p.view === id ? 'active' : ''}" data-view="${id}">${esc(label)}</button>`).join('')}</div>
          <div class="toolbar mt-3">
            <input class="input grow" data-search placeholder="Search tasks" value="${esc(p.search)}">
            <button class="btn btn-secondary" data-toggle-filters>${icon('filter', 15)} Filters</button>
          </div>
          ${p.filtersOpen ? `<div class="form-grid card card-pad" style="margin-bottom:16px">
            ${UI.field('Priority', UI.select('filter-priority', [{ value: 'all', label: 'All priorities' }, ...priorityOptions()], p.priority))}
            ${UI.field('Category', UI.select('filter-category', [{ value: 'all', label: 'All categories' }, ...categoryOptions()], p.category))}
            ${UI.field('Sort by', UI.select('filter-sort', [{ value: 'due', label: 'Due date' }, { value: 'priority', label: 'Priority' }, { value: 'created', label: 'Recently created' }, { value: 'title', label: 'Title' }], p.sort))}
          </div>` : ''}
          ${MDR.pages.tasks.renderRows(p, visibleRows)}
        </div>`;
    },
    openCreate(task) {
      const editing = Boolean(task);
      const form = task || { title: '', description: '', due_date: today(), due_time: '', priority: 'medium', category: 'Personal', tags: [], completed: false };
      UI.formModal({
        title: editing ? 'Edit task' : 'New task', submitLabel: editing ? 'Save changes' : 'Create task',
        body: `${UI.field('Title *', UI.input('title', form.title, 'text', 'placeholder="What needs doing?" maxlength="120" required'), { full: true })}
          ${UI.field('Description', UI.textarea('description', form.description, 3, 'maxlength="2000" placeholder="Optional details"'), { full: true })}
          ${UI.field('Due date', UI.input('due_date', form.due_date || '', 'date'))}
          ${UI.field('Due time', UI.input('due_time', form.due_time || '', 'time'))}
          ${UI.field('Priority', UI.select('priority', priorityOptions(), form.priority))}
          ${UI.field('Category', UI.select('category', categoryOptions(), form.category))}
          ${UI.field('Tags', UI.input('tags', (form.tags || []).join(', '), 'text', 'placeholder="work, important"'), { full: true, hint: 'Comma separated.' })}
          ${UI.checkbox('completed', 'Mark as completed', form.completed)}`,
        onSubmit: async (values) => {
          const errors = V.taskErrors(values);
          if (V.hasErrors(errors)) throw new Error(Object.values(errors).find(Boolean));
          const payload = {
            title: values.title.trim(), description: values.description || '', due_date: values.due_date || null,
            due_time: values.due_time || null, priority: values.priority, category: values.category,
            tags: String(values.tags || '').split(',').map((tag) => tag.trim()).filter(Boolean),
            completed: Boolean(values.completed), completed_at: values.completed && !task?.completed ? new Date().toISOString() : task?.completed_at || null,
          };
          if (editing) await MDR.store.update('tasks', task.id, payload);
          else await MDR.store.create('tasks', payload);
          await MDR.refresh();
          UI.toast(editing ? 'Task updated.' : 'Task created.');
        },
      });
    },
    mount(root) {
      const p = ps('tasks', { view: 'all', search: '', filtersOpen: false, priority: 'all', category: 'all', sort: 'due' });
      root.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { p.view = b.dataset.view; MDR.emit('mdr:render'); }));
      MDR.pages.tasks.attachRowListeners(root);
      root.querySelector('[data-search]')?.addEventListener('input', (event) => {
        p.search = event.target.value;
        const query = p.search.trim().toLowerCase();
        const visible = query ? (p.baseRows || []).filter((task) => `${task.title} ${task.description || ''} ${(task.tags || []).join(' ')}`.toLowerCase().includes(query)) : (p.baseRows || []);
        const slot = root.querySelector('[data-task-list]');
        if (slot) {
          slot.innerHTML = MDR.pages.tasks.renderRows(p, visible).replace(/^<div data-task-list>|<\/div>$/g, '');
          MDR.pages.tasks.attachRowListeners(slot);
        }
      });
      root.querySelector('[data-toggle-filters]')?.addEventListener('click', () => { p.filtersOpen = !p.filtersOpen; MDR.emit('mdr:render'); });
      root.querySelectorAll('[name^="filter-"]').forEach((selectNode) => selectNode.addEventListener('change', (event) => {
        p[event.target.name.replace('filter-', '')] = event.target.value; MDR.emit('mdr:render');
      }));
    },
  };

  /* ----------------------------------------------------------------- schedule */
  MDR.pages.schedule = {
    render() {
      const p = ps('schedule', { date: today() });
      const rows = U.sortBy((data().activities || []).filter((a) => a.date === p.date), (a) => a.start_time);
      return `${head('My Schedule', 'Plan your day with focused time blocks.', newButton('Add activity', 'new-activity'))}
        <div class="card card-pad">
          <div class="toolbar between"><div class="row"><button class="btn-icon" data-day-prev aria-label="Previous day">${icon('chevronLeft', 16)}</button>
            <input class="input" type="date" data-date value="${esc(p.date)}" style="width:170px">
            <button class="btn-icon" data-day-next aria-label="Next day">${icon('chevronRight', 16)}</button></div>
            <button class="btn btn-secondary" data-day-today>Today</button></div>
          ${rows.length ? `<div class="stack">${rows.map((a) => `<div class="list-item">
            <button class="tick ${a.completed ? 'done' : ''}" data-activity-toggle="${esc(a.id)}" aria-label="Toggle complete">${icon('check', 13)}</button>
            <div class="item-main"><div class="item-title ${a.completed ? 'done' : ''}">${esc(a.title)}</div>
              <div class="item-meta"><span class="badge" style="border-color:${esc(a.color)};color:${esc(a.color)}">${esc(U.formatTime(a.start_time, timeFormat()))} – ${esc(U.formatTime(a.end_time, timeFormat()))}</span>
              <span class="badge">${esc(a.category)}</span><span>${esc(U.durationLabel(a.start_time, a.end_time))}</span>${a.description ? `<span class="truncate">${esc(a.description)}</span>` : ''}</div></div>
            ${itemActions('activity', a.id)}</div>`).join('')}</div>` : UI.empty('No activities on this day', 'Add a time block to build your schedule.', `<button class="btn btn-primary" data-new-activity>${icon('plus', 15)} Add activity</button>`)}
        </div>`;
    },
    overlapWarning(form, editId) {
      const overlapsWith = (data().activities || []).filter((a) => a.id !== editId && a.date === form.date && U.overlaps(form, a));
      return overlapsWith.length ? `<div class="success-banner">${icon('alert', 16)}<span>Overlaps with: ${overlapsWith.map((a) => esc(a.title)).join(', ')}. You can still save.</span></div>` : '';
    },
    openCreate(activity, presetDate) {
      const editing = Boolean(activity);
      const form = activity || { title: '', description: '', date: presetDate || ps('schedule', { date: today() }).date, start_time: '09:00', end_time: '10:00', category: 'Personal', color: C.CATEGORY_COLORS.Personal, completed: false };
      UI.formModal({
        title: editing ? 'Edit activity' : 'New activity', submitLabel: editing ? 'Save changes' : 'Add activity',
        body: `${UI.field('Title *', UI.input('title', form.title, 'text', 'maxlength="120" required'), { full: true })}
          ${UI.field('Description', UI.textarea('description', form.description, 3), { full: true })}
          ${UI.field('Date *', UI.input('date', form.date, 'date', 'required'))}
          <div class="form-grid" style="grid-column:1/-1">
            ${UI.field('Start time *', UI.input('start_time', form.start_time, 'time', 'required'))}
            ${UI.field('End time *', UI.input('end_time', form.end_time, 'time', 'required'))}
          </div>
          ${UI.field('Category', UI.select('category', categoryOptions(), form.category))}
          ${UI.field('Color', UI.input('color', form.color, 'color'))}
          <div data-overlap class="full"></div>${UI.checkbox('completed', 'Completed', form.completed)}`,
        onOpen: (formNode) => {
          const check = () => {
            const values = Object.fromEntries(new FormData(formNode));
            formNode.querySelector('[data-overlap]').innerHTML = MDR.pages.schedule.overlapWarning(values, activity?.id);
          };
          formNode.addEventListener('input', check); check();
        },
        onSubmit: async (values) => {
          const errors = V.activityErrors(values);
          if (V.hasErrors(errors)) throw new Error(Object.values(errors).find(Boolean));
          const payload = {
            title: values.title.trim(), description: values.description || '', date: values.date,
            start_time: values.start_time, end_time: values.end_time, category: values.category,
            color: values.color || C.CATEGORY_COLORS[values.category] || C.CATEGORY_COLORS.Other, completed: Boolean(values.completed),
          };
          if (editing) await MDR.store.update('activities', activity.id, payload);
          else await MDR.store.create('activities', payload);
          ps('schedule', { date: today() }).date = payload.date;
          await MDR.refresh();
          UI.toast(editing ? 'Activity updated.' : 'Activity added.');
        },
      });
    },
    mount(root) {
      const p = ps('schedule', { date: today() });
      root.querySelector('[data-date]')?.addEventListener('change', (event) => { p.date = event.target.value; MDR.emit('mdr:render'); });
      root.querySelector('[data-day-prev]')?.addEventListener('click', () => { p.date = U.addDaysISO(p.date, -1); MDR.emit('mdr:render'); });
      root.querySelector('[data-day-next]')?.addEventListener('click', () => { p.date = U.addDaysISO(p.date, 1); MDR.emit('mdr:render'); });
      root.querySelector('[data-day-today]')?.addEventListener('click', () => { p.date = today(); MDR.emit('mdr:render'); });
      root.querySelectorAll('[data-new-activity]').forEach((b) => b.addEventListener('click', () => MDR.pages.schedule.openCreate()));
      root.querySelectorAll('[data-activity-toggle]').forEach((b) => b.addEventListener('click', async () => {
        const item = data().activities.find((a) => a.id === b.dataset.activityToggle);
        if (item) { await MDR.store.update('activities', item.id, { completed: !item.completed }); await MDR.refresh(); }
      }));
      root.querySelectorAll('[data-activity-edit]').forEach((b) => b.addEventListener('click', () => MDR.pages.schedule.openCreate(data().activities.find((a) => a.id === b.dataset.activityEdit))));
      root.querySelectorAll('[data-activity-delete]').forEach((b) => b.addEventListener('click', () => removeRecord('activities', b.dataset.activityDelete, 'Activity')));
    },
  };

  /* ----------------------------------------------------------------- calendar */
  MDR.pages.calendar = {
    render() {
      const p = ps('calendar', { view: 'month', anchor: today(), selected: today() });
      const weekStart = profile().week_start || 'monday';
      const periodLabel = p.view === 'month'
        ? U.parseDateOnly(p.anchor).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
        : `${U.formatShortDate(U.rangeForWeek(p.anchor, weekStart)[0])} – ${U.formatShortDate(U.rangeForWeek(p.anchor, weekStart)[6])}`;
      let grid = '';
      if (p.view === 'month') {
        const dates = U.rangeForMonth(p.anchor, weekStart);
        const dows = weekStart === 'monday' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        grid = `<div class="calendar-grid">${dows.map((d) => `<div class="calendar-dow">${d}</div>`).join('')}${dates.map((date) => {
          const acts = (data().activities || []).filter((a) => a.date === date);
          const tasks = (data().tasks || []).filter((t) => t.due_date === date);
          const other = date.slice(0, 7) !== p.anchor.slice(0, 7);
          return `<button class="calendar-cell ${other ? 'other' : ''} ${date === today() ? 'today' : ''} ${date === p.selected ? 'active' : ''}" data-cal-date="${date}">
            <span class="calendar-day">${Number(date.slice(8))}</span>
            ${acts.slice(0, 2).map((a) => `<span class="calendar-event activity">${esc(a.title)}</span>`).join('')}
            ${tasks.slice(0, 2 - Math.min(acts.length, 2)).map((t) => `<span class="calendar-event">${esc(t.title)}</span>`).join('')}
            ${acts.length + tasks.length > 2 ? `<span class="tiny muted">+${acts.length + tasks.length - 2} more</span>` : ''}
          </button>`;
        }).join('')}</div>`;
      } else if (p.view === 'week') {
        grid = `<div class="week-strip">${U.rangeForWeek(p.anchor, weekStart).map((date) => {
          const count = (data().activities || []).filter((a) => a.date === date).length + (data().tasks || []).filter((t) => t.due_date === date).length;
          return `<button class="week-day ${date === p.selected ? 'active' : ''}" data-cal-week="${date}"><div class="bold">${U.parseDateOnly(date).toLocaleDateString(undefined, { weekday: 'short' })}</div><div class="stat-value">${Number(date.slice(8))}</div><div class="tiny">${count} items</div></button>`;
        }).join('')}</div>`;
      } else {
        const acts = U.sortBy((data().activities || []).filter((a) => a.date === p.selected), (a) => a.start_time);
        const tasks = (data().tasks || []).filter((t) => t.due_date === p.selected);
        grid = `<div class="grid grid-2"><div><h3 class="section-title">Activities</h3><div class="list mt-2">${acts.length ? acts.map((a) => `<div class="list-item"><span class="badge">${esc(U.formatTime(a.start_time, timeFormat()))}</span><div class="item-main"><div class="item-title">${esc(a.title)}</div><div class="item-meta">${esc(a.category)} · ${esc(U.durationLabel(a.start_time, a.end_time))}</div></div></div>`).join('') : UI.empty('No activities', 'Add an activity for this day.')}</div></div>
          <div><h3 class="section-title">Tasks</h3><div class="list mt-2">${tasks.length ? tasks.map((t) => `<div class="list-item"><span class="badge ${t.completed ? 'done' : ''}">${t.completed ? 'Done' : 'Open'}</span><div class="item-main"><div class="item-title ${t.completed ? 'done' : ''}">${esc(t.title)}</div><div class="item-meta">${esc(t.priority)} · ${esc(t.category)}</div></div></div>`).join('') : UI.empty('No tasks', 'Add a task for this day.')}</div></div></div>`;
      }
      return `${head('Calendar', 'See tasks and scheduled activities together.', `<div class="segmented">${['day', 'week', 'month'].map((v) => `<button class="${p.view === v ? 'active' : ''}" data-cal-view="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div>`)}
        <div class="card card-pad">
          <div class="toolbar between"><div class="row"><button class="btn-icon" data-cal-prev aria-label="Previous period">${icon('chevronLeft', 16)}</button><strong>${esc(periodLabel)}</strong><button class="btn-icon" data-cal-next aria-label="Next period">${icon('chevronRight', 16)}</button></div>
            <div class="row"><button class="btn btn-secondary" data-cal-today>Today</button><button class="btn btn-secondary" data-cal-add-task>${icon('plus', 15)} Task</button><button class="btn btn-primary" data-cal-add-activity>${icon('plus', 15)} Activity</button></div></div>
          <input class="input" type="date" data-cal-jump value="${esc(p.selected)}" style="max-width:190px;margin-bottom:14px">
          ${grid}
        </div>`;
    },
    openCreate(kind, presetDate) {
      const date = presetDate || ps('calendar', { selected: today() }).selected;
      const activity = kind === 'activity';
      UI.formModal({
        title: `Add ${activity ? 'activity' : 'task'}`, submitLabel: 'Add',
        body: `${UI.field('Title *', UI.input('title', '', 'text', 'maxlength="120" required'), { full: true })}
          ${UI.field('Date *', UI.input('date', date, 'date', 'required'))}
          ${UI.field(activity ? 'Start time *' : 'Due time', UI.input('time', activity ? '09:00' : '', 'time', activity ? 'required' : ''))}
          ${activity ? UI.field('End time *', UI.input('end_time', '10:00', 'time', 'required')) : ''}
          ${UI.field('Category', UI.select('category', categoryOptions(), 'Personal'))}`,
        onSubmit: async (values) => {
          if (activity) {
            const errors = V.activityErrors({ ...values, start_time: values.time, end_time: values.end_time });
            if (V.hasErrors(errors)) throw new Error(Object.values(errors).find(Boolean));
            await MDR.store.create('activities', { title: values.title.trim(), description: '', date: values.date, start_time: values.time, end_time: values.end_time, category: values.category, color: C.CATEGORY_COLORS[values.category], completed: false });
          } else {
            const errors = V.taskErrors({ title: values.title, due_date: values.date, due_time: values.time });
            if (V.hasErrors(errors)) throw new Error(Object.values(errors).find(Boolean));
            await MDR.store.create('tasks', { title: values.title.trim(), description: '', due_date: values.date, due_time: values.time || null, priority: 'medium', category: values.category, tags: [], completed: false, completed_at: null });
          }
          const p = ps('calendar', { selected: today() }); p.selected = values.date; p.anchor = values.date;
          await MDR.refresh(); UI.toast('Added to calendar.');
        },
      });
    },
    mount(root) {
      const p = ps('calendar', { view: 'month', anchor: today(), selected: today() });
      root.querySelectorAll('[data-cal-view]').forEach((b) => b.addEventListener('click', () => { p.view = b.dataset.calView; MDR.emit('mdr:render'); }));
      const step = () => p.view === 'month' ? 1 : p.view === 'week' ? 7 : 1;
      root.querySelector('[data-cal-prev]')?.addEventListener('click', () => { p.anchor = U.addDaysISO(p.anchor, -step()); MDR.emit('mdr:render'); });
      root.querySelector('[data-cal-next]')?.addEventListener('click', () => { p.anchor = U.addDaysISO(p.anchor, step()); MDR.emit('mdr:render'); });
      root.querySelector('[data-cal-today]')?.addEventListener('click', () => { p.anchor = today(); p.selected = today(); MDR.emit('mdr:render'); });
      root.querySelector('[data-cal-jump]')?.addEventListener('change', (event) => { p.selected = event.target.value; p.anchor = event.target.value; MDR.emit('mdr:render'); });
      root.querySelectorAll('[data-cal-date], [data-cal-week]').forEach((cell) => {
        const date = cell.dataset.calDate || cell.dataset.calWeek;
        cell.addEventListener('click', () => { p.selected = date; p.view = cell.dataset.calWeek ? 'day' : p.view; MDR.emit('mdr:render'); });
        cell.addEventListener('dblclick', () => MDR.pages.calendar.openCreate('activity', date));
      });
      root.querySelector('[data-cal-add-task]')?.addEventListener('click', () => MDR.pages.calendar.openCreate('task'));
      root.querySelector('[data-cal-add-activity]')?.addEventListener('click', () => MDR.pages.calendar.openCreate('activity'));
    },
  };
})(window.MDR);
