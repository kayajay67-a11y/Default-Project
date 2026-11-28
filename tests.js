/* Browser test harness for the static app. Open tests.html in a browser. */
(function () {
  'use strict';
  const MDR = window.MDR;
  const U = MDR.util, V = MDR.validation, A = MDR.analytics;
  const results = [];
  let passed = 0, failed = 0;

  function log(name, ok, detail) {
    results.push({ name, ok, detail });
    if (ok) passed += 1; else failed += 1;
  }
  function check(name, condition, detail) { log(name, Boolean(condition), detail); }
  function equal(name, actual, expected) { check(name, actual === expected, `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); }
  function throws(name, fn) {
    try { fn(); check(name, false, 'expected an error'); }
    catch (error) { check(name, true, error.message); }
  }
  async function throwsAsync(name, fn) {
    try { await fn(); check(name, false, 'expected an error'); }
    catch (error) { check(name, true, error.message); }
  }
  function render() {
    const summary = document.getElementById('summary');
    const output = document.getElementById('results');
    summary.innerHTML = `<strong>${passed} passed · ${failed} failed</strong><div class="small muted mt-1">${failed ? 'Some checks failed.' : 'All checks passed.'}</div>`;
    summary.className = `card card-pad ${failed ? 'error-banner' : 'success-banner'}`;
    output.innerHTML = results.map((row) => `<div class="test-line ${row.ok ? 'pass' : 'fail'}">${row.ok ? '✓' : '✕'} <strong>${row.name}</strong>${!row.ok && row.detail ? `<div class="tiny muted">${row.detail}</div>` : ''}</div>`).join('');
  }

  async function run() {
    try {
      equal('nine navigation sections', MDR.constants.NAV_ITEMS.length, 9);
      equal('localDate format', U.localDate(new Date(2026, 0, 5)), '2026-01-05');
      equal('addDaysISO crosses month', U.addDaysISO('2026-01-31', 1), '2026-02-01');
      equal('formatTime 12h', U.formatTime('13:05', '12h'), '1:05 PM');
      equal('formatTime midnight 12h', U.formatTime('00:30', '12h'), '12:30 AM');
      equal('isValidDate rejects impossible date', U.isValidDate('2026-02-30'), false);
      equal('isValidTime accepts 23:59', U.isValidTime('23:59'), true);
      equal('overlap half-open boundary', U.overlaps({ start_time: '09:00', end_time: '10:00' }, { start_time: '10:00', end_time: '11:00' }), false);
      equal('rangeForWeek monday start', U.rangeForWeek('2026-01-07', 'monday')[0], '2026-01-05');

      equal('email validation', V.email('not-an-email') ? 'invalid' : 'valid', 'invalid');
      equal('password validation', V.password('short') ? 'invalid' : 'valid', 'invalid');
      check('activity end after start', !V.hasErrors(V.activityErrors({ title: 'Work', date: '2026-01-05', start_time: '09:00', end_time: '10:00', description: '' })));
      check('activity rejects bad range', Boolean(V.activityErrors({ title: 'Work', date: '2026-01-05', start_time: '10:00', end_time: '09:00' }).end_time));
      check('task requires title', Boolean(V.taskErrors({ title: '', description: '', due_date: '', due_time: '' }).title));

      const tasks = [
        { id: 'a', title: 'A', completed: true, due_date: '2026-01-05', due_time: '09:00', priority: 'high', category: 'Work' },
        { id: 'b', title: 'B', completed: false, due_date: '2026-01-05', due_time: '10:00', priority: 'low', category: 'Work' },
        { id: 'c', title: 'C', completed: false, due_date: '2026-01-04', due_time: '08:00', priority: 'medium', category: 'Personal' },
      ];
      const stats = A.taskStats(tasks, '2026-01-05');
      equal('task total', stats.total, 3);
      equal('task overdue', stats.overdue, 1);
      equal('task due today productivity', stats.productivity, 50);
      equal('daily productivity rows', A.dailyProductivity(tasks, 14, '2026-01-05').length, 14);
      equal('habit streak counts backwards', A.habitStreak('h1', [{ habit_id: 'h1', date: '2026-01-05' }, { habit_id: 'h1', date: '2026-01-04' }], '2026-01-05'), 2);
      const exported = JSON.parse(A.exportData({ tasks, activities: [], habits: [], habit_completions: [], reminders: [], notifications: [], notes: [] }));
      equal('export includes timestamp', Boolean(exported.exported_at), true);

      const usersKey = 'mdr_local_users';
      const sessionKey = 'mdr_local_session';
      const savedUsers = localStorage.getItem(usersKey);
      const savedSession = localStorage.getItem(sessionKey);
      const email = `test_${Date.now()}@example.com`;
      let userId = null;
      try {
        const signUpResult = await MDR.auth.signUp(email, 'password123', 'Test User');
        const authUser = signUpResult.user;
        userId = authUser.id;
        equal('signup returns user', authUser.email, email);
        equal('current user after signup', MDR.localAuth.currentUser().id, userId);
        equal('default profile timezone format', MDR.localAuth.getProfile(userId).time_format, '24h');
        await throwsAsync('wrong password rejected', () => MDR.localAuth.signIn(email, 'wrongpassword'));
        equal('sign in works', (await MDR.localAuth.signIn(email, 'password123')).id, userId);
        await MDR.localAuth.changePassword('password123', 'newpassword123');
        equal('changed password works', (await MDR.localAuth.signIn(email, 'newpassword123')).id, userId);
        await MDR.localAuth.resetPassword(email, 'resetpassword123');
        equal('reset password works', (await MDR.localAuth.signIn(email, 'resetpassword123')).id, userId);

        MDR.state.user = authUser;
        const created = await MDR.store.create('tasks', { title: 'Browser test task', description: '', due_date: '2026-01-05', due_time: null, priority: 'medium', category: 'Personal', tags: [], completed: false, completed_at: null });
        check('store create adds id/user', Boolean(created.id) && created.user_id === userId);
        const updated = await MDR.store.update('tasks', created.id, { completed: true });
        equal('store update', updated.completed, true);
        const loaded = await MDR.store.loadAll(authUser);
        equal('store persists task', loaded.tasks.length, 1);
        const first = await MDR.store.insertNotification({ title: 'Test', body: 'Once', type: 'system', reference_id: null, dedupe_key: 'test:dedupe' });
        const duplicate = await MDR.store.insertNotification({ title: 'Test', body: 'Twice', type: 'system', reference_id: null, dedupe_key: 'test:dedupe' });
        check('notification dedupe inserts once', Boolean(first) && duplicate === null);
        await MDR.store.remove('tasks', created.id);
        equal('store remove', (await MDR.store.loadAll(authUser)).tasks.length, 0);
      } finally {
        MDR.state.user = null;
        MDR.localAuth.signOut();
        [usersKey, sessionKey, `mdr_local_profile_${userId}`, `mdr_local_data_${userId}`].forEach((key) => {
          if (key === usersKey && savedUsers !== null) localStorage.setItem(key, savedUsers);
          else if (key === sessionKey && savedSession !== null) localStorage.setItem(key, savedSession);
          else if (userId && key.includes(userId)) localStorage.removeItem(key);
          else if (key === usersKey || key === sessionKey) localStorage.removeItem(key);
        });
      }
    } catch (error) {
      log('Unhandled test error', false, error.message || String(error));
    }
    render();
  }

  window.addEventListener('DOMContentLoaded', run);
})();
