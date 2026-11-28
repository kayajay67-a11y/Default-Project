/* My Daily Routine — data, auth, dates, validation, analytics and notifications.
 * Plain browser JavaScript. No build step, packages or Node. */
window.MDR = window.MDR || {};
(function (MDR) {
  'use strict';

  /* ---------------------------------------------------------------- constants */
  const CATEGORIES = ['Personal', 'Work', 'Study', 'Exercise', 'Health', 'Family', 'Travel', 'Other'];
  const PRIORITIES = ['low', 'medium', 'high'];
  const CATEGORY_COLORS = {
    Personal: '#8b5cf6', Work: '#2563eb', Study: '#0ea5e9', Exercise: '#f59e0b',
    Health: '#10b981', Family: '#ec4899', Travel: '#14b8a6', Other: '#64748b',
  };
  const NOTE_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', icon: 'grid' },
    { id: 'schedule', label: 'My Schedule', icon: 'clock' },
    { id: 'tasks', label: 'Tasks', icon: 'checklist' },
    { id: 'calendar', label: 'Calendar', icon: 'calendar' },
    { id: 'habits', label: 'Habits', icon: 'target' },
    { id: 'reminders', label: 'Reminders', icon: 'bell' },
    { id: 'notes', label: 'Notes', icon: 'note' },
    { id: 'analytics', label: 'Analytics', icon: 'chart' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];
  const TABLES = ['tasks', 'activities', 'habits', 'habit_completions', 'reminders', 'notifications', 'notes'];
  const NO_UPDATED_AT = new Set(['habit_completions', 'notifications']);

  const emptyData = () => ({
    tasks: [], activities: [], habits: [], habit_completions: [],
    reminders: [], notifications: [], notes: [],
  });

  MDR.constants = { CATEGORIES, PRIORITIES, CATEGORY_COLORS, NOTE_COLORS, NAV_ITEMS, TABLES };

  MDR.state = {
    user: null,
    profile: null,
    data: emptyData(),
    loading: true,
    section: 'dashboard',
    authMode: 'login',
    message: '',
    backendMode: 'local',
  };
  MDR.pageState = {};

  /* ---------------------------------------------------------------- utilities */
  function uid(prefix) {
    const base = (window.crypto && typeof window.crypto.randomUUID === 'function')
      ? window.crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    return prefix ? `${prefix}_${base}` : base;
  }
  const pad = (n) => String(n).padStart(2, '0');
  const localDate = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const localTime = (date = new Date()) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const localDateTime = (date = new Date()) => `${localDate(date)}T${localTime(date)}`;
  const parseDateOnly = (value) => {
    const parts = String(value || '').split('-').map(Number);
    return new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  };
  const combineDateTime = (date, time) => {
    if (!date || !time) return null;
    const parsed = parseDateOnly(date);
    const t = String(time).split(':').map(Number);
    parsed.setHours(t[0] || 0, t[1] || 0, 0, 0);
    return parsed;
  };
  const formatTime = (time, format) => {
    if (!time) return '';
    if (format === '12h') {
      const [h, m] = String(time).split(':').map(Number);
      const suffix = h >= 12 ? 'PM' : 'AM';
      const hour = h % 12 || 12;
      return `${hour}:${pad(m)} ${suffix}`;
    }
    return String(time).slice(0, 5);
  };
  const formatClock = (date, format) => formatTime(localTime(date), format);
  const formatLongDate = (date) => date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const formatShortDate = (value) => {
    const date = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseDateOnly(value) : new Date(value);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const formatRelative = (iso, format = '24h') => {
    if (!iso) return '';
    const date = new Date(iso);
    const today = localDate();
    const day = localDate(date);
    const time = formatTime(localTime(date), format);
    if (day === today) return `Today, ${time}`;
    if (day === localDate(new Date(Date.now() - 86400000))) return `Yesterday, ${time}`;
    if (day === localDate(new Date(Date.now() + 86400000))) return `Tomorrow, ${time}`;
    return formatShortDate(date);
  };
  const addDaysISO = (value, days) => {
    const date = parseDateOnly(value);
    date.setDate(date.getDate() + days);
    return localDate(date);
  };
  const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const addMonthsISO = (value, count) => {
    const date = parseDateOnly(value);
    const day = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + count);
    date.setDate(Math.min(day, daysInMonth(date.getFullYear(), date.getMonth())));
    return localDate(date);
  };
  const rangeForWeek = (anchor, weekStart = 'monday') => {
    const date = parseDateOnly(anchor);
    const day = date.getDay();
    const diff = weekStart === 'sunday' ? day : (day + 6) % 7;
    const start = new Date(date);
    start.setDate(date.getDate() - diff);
    return Array.from({ length: 7 }, (_, i) => localDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
  };
  const rangeForMonth = (anchor, weekStart = 'monday') => {
    const date = parseDateOnly(anchor);
    const first = new Date(date.getFullYear(), date.getMonth(), 1);
    const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    const firstDiff = weekStart === 'sunday' ? first.getDay() : (first.getDay() + 6) % 7;
    const lastDiff = weekStart === 'sunday' ? 6 - last.getDay() : (7 - last.getDay()) % 7;
    const start = new Date(first); start.setDate(first.getDate() - firstDiff);
    const end = new Date(last); end.setDate(last.getDate() + lastDiff);
    const result = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) result.push(localDate(d));
    return result;
  };
  const getWeekNumber = (value) => {
    const date = typeof value === 'string' && value.length === 10 ? parseDateOnly(value) : new Date(value);
    const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    target.setDate(target.getDate() + 4 - (target.getDay() || 7));
    const yearStart = new Date(target.getFullYear(), 0, 1);
    return Math.ceil(((target - yearStart) / 86400000 + 1) / 7);
  };
  const minutes = (time) => {
    const [h, m] = String(time || '0:0').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const overlaps = (a, b) => minutes(a.start_time) < minutes(b.end_time) && minutes(b.start_time) < minutes(a.end_time);
  const durationLabel = (start, end) => {
    const total = minutes(end) - minutes(start);
    if (total <= 0) return '0m';
    const h = Math.floor(total / 60), m = total % 60;
    return `${h ? `${h}h` : ''}${m ? `${h ? ' ' : ''}${m}m` : ''}`;
  };
  const isValidTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ''));
  const isValidDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
    return localDate(parseDateOnly(value)) === value;
  };
  const escapeHtml = (value) => String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || min));
  const byId = (id) => document.getElementById(id);
  const percent = (done, total) => (total === 0 ? 0 : Math.round((done / total) * 100));
  const sortBy = (items, getter, direction = 'asc') => [...items].sort((a, b) => {
    const av = getter(a), bv = getter(b);
    const result = av < bv ? -1 : av > bv ? 1 : 0;
    return direction === 'desc' ? -result : result;
  });

  MDR.util = {
    uid, pad, localDate, localTime, localDateTime, parseDateOnly, combineDateTime,
    formatTime, formatClock, formatLongDate, formatShortDate, formatRelative,
    addDaysISO, addMonthsISO, daysInMonth, rangeForWeek, rangeForMonth, getWeekNumber,
    minutes, overlaps, durationLabel, isValidTime, isValidDate, escapeHtml, clamp, byId, percent, sortBy,
  };

  MDR.emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));
  MDR.on = (name, handler) => {
    window.addEventListener(name, handler);
    return () => window.removeEventListener(name, handler);
  };

  /* ---------------------------------------------------------------- validation */
  const required = (value, label = 'This field') => String(value ?? '').trim() ? '' : `${label} is required.`;
  const maxLength = (value, max, label = 'This field') => String(value ?? '').length > max
    ? `${label} must be ${max} characters or fewer.` : '';
  const email = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim()) ? '' : 'Enter a valid email address.';
  const password = (value) => String(value || '').length >= 8 ? '' : 'Password must be at least 8 characters.';
  const activityErrors = (form) => {
    const errors = { title: required(form.title, 'Title'), description: maxLength(form.description, 1000, 'Description') };
    errors.date = isValidDate(form.date) ? '' : 'Choose a valid date.';
    errors.start_time = isValidTime(form.start_time) ? '' : 'Choose a valid start time.';
    errors.end_time = isValidTime(form.end_time) ? '' : 'Choose a valid end time.';
    if (!errors.start_time && !errors.end_time && minutes(form.end_time) <= minutes(form.start_time)) {
      errors.end_time = 'End time must be after start time.';
    }
    return errors;
  };
  const taskErrors = (form) => ({
    title: required(form.title, 'Title') || maxLength(form.title, 120, 'Title'),
    description: maxLength(form.description, 2000, 'Description'),
    due_date: form.due_date && !isValidDate(form.due_date) ? 'Choose a valid date.' : '',
    due_time: form.due_time && !isValidTime(form.due_time) ? 'Choose a valid time.' : '',
  });
  const reminderErrors = (form) => {
    let valid = false;
    if (form.remind_at && !Number.isNaN(new Date(form.remind_at).getTime())) valid = true;
    return {
      title: required(form.title, 'Title') || maxLength(form.title, 120, 'Title'),
      remind_at: valid ? '' : 'Choose a valid date and time.',
      message: maxLength(form.message, 500, 'Message'),
    };
  };
  const hasErrors = (errors) => Object.values(errors || {}).some(Boolean);
  MDR.validation = { required, maxLength, email, password, activityErrors, taskErrors, reminderErrors, hasErrors };

  /* ---------------------------------------------------------------- local auth */
  const LS = {
    users: 'mdr_local_users', session: 'mdr_local_session', profile: 'mdr_local_profile_', data: 'mdr_local_data_',
  };
  const hex = (buffer) => Array.from(new Uint8Array(buffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
  function simpleHash(input) {
    let hash = 2166136261;
    for (let i = 0; i < input.length; i += 1) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return `simple_${(hash >>> 0).toString(16).padStart(8, '0')}`;
  }
  async function hashPassword(value, salt) {
    try {
      if (!window.crypto || !window.crypto.subtle) return simpleHash(`${salt}:${value}`);
      const encoder = new TextEncoder();
      const key = await window.crypto.subtle.importKey('raw', encoder.encode(value), 'PBKDF2', false, ['deriveBits']);
      const bits = await window.crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: encoder.encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256,
      );
      return hex(bits);
    } catch (_) {
      return simpleHash(`${salt}:${value}`);
    }
  }
  function defaultProfile(user, fullName) {
    const now = localDateTime();
    return {
      id: user.id, email: user.email, full_name: fullName || user.email.split('@')[0],
      avatar_url: null, theme: 'light', time_format: '24h', week_start: 'monday',
      notifications_enabled: true, browser_notifications: true, due_alerts_enabled: true,
      reminder_lead_minutes: 10, created_at: now, updated_at: now,
    };
  }
  const localAuth = {
    getUsers() { try { return JSON.parse(localStorage.getItem(LS.users) || '[]'); } catch (_) { return []; } },
    saveUsers(users) { localStorage.setItem(LS.users, JSON.stringify(users)); },
    getSessionId() { try { return JSON.parse(localStorage.getItem(LS.session) || 'null'); } catch (_) { return null; } },
    setSession(id) { localStorage.setItem(LS.session, JSON.stringify(id)); MDR.emit('mdr:auth'); },
    currentUser() {
      const id = this.getSessionId();
      return id ? this.getUsers().find((u) => u.id === id) || null : null;
    },
    async signUp(emailValue, passwordValue, fullName) {
      const emailAddress = String(emailValue || '').trim().toLowerCase();
      const users = this.getUsers();
      if (users.some((u) => u.email === emailAddress)) throw new Error('An account with this email already exists.');
      const user = {
        id: uid('u'), email: emailAddress, full_name: String(fullName || '').trim() || emailAddress.split('@')[0],
        password_hash: '', created_at: localDateTime(),
      };
      user.password_hash = await hashPassword(passwordValue, user.id);
      users.push(user);
      this.saveUsers(users);
      localStorage.setItem(`${LS.profile}${user.id}`, JSON.stringify(defaultProfile(user, user.full_name)));
      localStorage.setItem(`${LS.data}${user.id}`, JSON.stringify(emptyData()));
      this.setSession(user.id);
      return { id: user.id, email: user.email };
    },
    async signIn(emailValue, passwordValue) {
      const emailAddress = String(emailValue || '').trim().toLowerCase();
      const user = this.getUsers().find((u) => u.email === emailAddress);
      if (!user) throw new Error('No account found for that email.');
      const hash = await hashPassword(passwordValue, user.id);
      if (hash !== user.password_hash) throw new Error('Incorrect password. Please try again.');
      this.setSession(user.id);
      return { id: user.id, email: user.email };
    },
    signOut() { localStorage.removeItem(LS.session); MDR.emit('mdr:auth'); },
    async changePassword(current, next) {
      const user = this.currentUser();
      if (!user) throw new Error('You must be signed in.');
      const hash = await hashPassword(current, user.id);
      if (hash !== user.password_hash) throw new Error('Current password is incorrect.');
      const users = this.getUsers();
      const record = users.find((u) => u.id === user.id);
      record.password_hash = await hashPassword(next, user.id);
      this.saveUsers(users);
    },
    async resetPassword(emailValue, next) {
      const emailAddress = String(emailValue || '').trim().toLowerCase();
      const users = this.getUsers();
      const record = users.find((u) => u.email === emailAddress);
      if (!record) throw new Error('No account found for that email.');
      record.password_hash = await hashPassword(next, record.id);
      this.saveUsers(users);
    },
    getProfile(userId) {
      const raw = localStorage.getItem(`${LS.profile}${userId}`);
      if (raw) { try { return JSON.parse(raw); } catch (_) { /* fall through */ } }
      const user = this.getUsers().find((u) => u.id === userId) || { id: userId, email: '' };
      const profile = defaultProfile(user);
      localStorage.setItem(`${LS.profile}${userId}`, JSON.stringify(profile));
      return profile;
    },
    saveProfile(profile) {
      localStorage.setItem(`${LS.profile}${profile.id}`, JSON.stringify({ ...profile, updated_at: localDateTime() }));
      MDR.emit('mdr:data');
      return profile;
    },
    readData(userId) {
      try {
        const saved = JSON.parse(localStorage.getItem(`${LS.data}${userId}`) || 'null');
        return { ...emptyData(), ...(saved || {}) };
      } catch (_) { return emptyData(); }
    },
    writeData(userId, data) {
      localStorage.setItem(`${LS.data}${userId}`, JSON.stringify(data));
      MDR.emit('mdr:data');
    },
    subscribe(handler) {
      const storage = (event) => {
        if (!event.key || event.key === LS.session || event.key === LS.users || event.key.startsWith(LS.profile)) handler();
      };
      window.addEventListener('storage', storage);
      window.addEventListener('mdr:auth', handler);
      return () => { window.removeEventListener('storage', storage); window.removeEventListener('mdr:auth', handler); };
    },
  };
  MDR.localAuth = localAuth;

  /* ------------------------------------------------------------- supabase REST */
  const config = window.MDR_CONFIG || {};
  const supabaseUrl = String(config.supabaseUrl || '').trim().replace(/\/$/, '');
  const supabaseKey = String(config.supabaseKey || config.supabaseAnonKey || '').trim();
  const SB_SESSION = 'mdr_sb_session';
  const supabaseApi = {
    enabled: Boolean(supabaseUrl && supabaseKey),
    getSession() {
      try { return JSON.parse(localStorage.getItem(SB_SESSION) || 'null'); } catch (_) { return null; }
    },
    saveSession(data) {
      if (!data || !data.access_token) return;
      const session = {
        access_token: data.access_token, refresh_token: data.refresh_token || '',
        expires_at: Date.now() + ((data.expires_in || 3600) * 1000) - 60000, user: data.user || null,
      };
      localStorage.setItem(SB_SESSION, JSON.stringify(session));
      MDR.emit('mdr:auth');
    },
    clearSession() { localStorage.removeItem(SB_SESSION); MDR.emit('mdr:auth'); },
    headers(auth = true, extra = {}) {
      const session = this.getSession();
      const headers = { apikey: supabaseKey, 'Content-Type': 'application/json', ...extra };
      if (auth && session && session.access_token) headers.Authorization = `Bearer ${session.access_token}`;
      return headers;
    },
    messageFrom(data, status) {
      if (data && typeof data === 'object') return data.message || data.msg || data.error_description || data.error || `Request failed (${status}).`;
      return `Request failed (${status}).`;
    },
    async request(path, options = {}) {
      const response = await fetch(`${supabaseUrl}${path}`, {
        ...options, headers: { ...this.headers(options.auth !== false), ...(options.headers || {}) },
      });
      const text = await response.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }
      if (!response.ok) {
        const error = new Error(this.messageFrom(data, response.status));
        error.status = response.status;
        throw error;
      }
      return data;
    },
    async refresh() {
      const session = this.getSession();
      if (!session || !session.refresh_token) throw new Error('Your session has expired. Please sign in again.');
      const data = await this.request('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', auth: false, body: JSON.stringify({ refresh_token: session.refresh_token }),
      });
      this.saveSession(data);
      return data;
    },
    async user() {
      const session = this.getSession();
      if (!session) return null;
      try { return await this.request('/auth/v1/user'); } catch (error) {
        if (error.status === 401) { await this.refresh(); return this.request('/auth/v1/user'); }
        throw error;
      }
    },
    async signUp(emailValue, passwordValue, fullName) {
      const data = await this.request('/auth/v1/signup', {
        method: 'POST', auth: false,
        body: JSON.stringify({ email: emailValue, password: passwordValue, data: { full_name: fullName } }),
      });
      if (data.session) this.saveSession(data.session);
      return { user: data.user, session: data.session };
    },
    async signIn(emailValue, passwordValue) {
      const data = await this.request('/auth/v1/token?grant_type=password', {
        method: 'POST', auth: false, body: JSON.stringify({ email: emailValue, password: passwordValue }),
      });
      this.saveSession(data);
      return data.user;
    },
    async signOut() {
      try { await this.request('/auth/v1/logout', { method: 'POST' }); } catch (_) { /* local cleanup still runs */ }
      this.clearSession();
    },
    async recover(emailValue) {
      const redirect = `${window.location.origin}${window.location.pathname}#/auth?mode=reset`;
      return this.request(`/auth/v1/recover?redirect_to=${encodeURIComponent(redirect)}`, {
        method: 'POST', auth: false, body: JSON.stringify({ email: emailValue }),
      });
    },
    async updatePassword(passwordValue) {
      return this.request('/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password: passwordValue }) });
    },
    fromRecoveryHash(hash) {
      const params = new URLSearchParams(String(hash).replace(/^#/, ''));
      if (!params.get('access_token')) return false;
      this.saveSession({
        access_token: params.get('access_token'), refresh_token: params.get('refresh_token'), expires_in: Number(params.get('expires_in')) || 3600,
      });
      return true;
    },
    async select(table) {
      return this.request(`/rest/v1/${table}?select=*&order=created_at.desc`);
    },
    async selectById(table, field, value) {
      return this.request(`/rest/v1/${table}?select=*&${field}=eq.${encodeURIComponent(value)}`);
    },
    async insert(table, row) {
      return this.request(`/rest/v1/${table}`, {
        method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row),
      });
    },
    async update(table, id, patch) {
      return this.request(`/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(patch),
      });
    },
    async remove(table, id) {
      return this.request(`/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
    },
    async insertNotification(row) {
      const data = await this.request('/rest/v1/notifications?on_conflict=user_id,dedupe_key', {
        method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify(row),
      });
      return Array.isArray(data) ? data[0] || null : data;
    },
  };
  MDR.supabaseApi = supabaseApi;

  /* ------------------------------------------------------------------- auth API */
  MDR.auth = {
    async currentUser() {
      if (supabaseApi.enabled) {
        const user = await supabaseApi.user();
        return user ? { id: user.id, email: user.email } : null;
      }
      const user = localAuth.currentUser();
      return user ? { id: user.id, email: user.email } : null;
    },
    async signUp(email, passwordValue, fullName) {
      if (supabaseApi.enabled) {
        const result = await supabaseApi.signUp(email, passwordValue, fullName);
        if (!result.user) return { user: null, needsConfirmation: true };
        return { user: { id: result.user.id, email: result.user.email }, needsConfirmation: !result.session };
      }
      return { user: await localAuth.signUp(email, passwordValue, fullName), needsConfirmation: false };
    },
    async signIn(email, passwordValue) {
      if (supabaseApi.enabled) {
        const user = await supabaseApi.signIn(email, passwordValue);
        return { id: user.id, email: user.email };
      }
      return localAuth.signIn(email, passwordValue);
    },
    async signOut() { if (supabaseApi.enabled) await supabaseApi.signOut(); else localAuth.signOut(); },
    async sendPasswordReset(emailValue, localNewPassword) {
      if (supabaseApi.enabled) return supabaseApi.recover(emailValue);
      if (!localNewPassword) throw new Error('Enter a new password for local mode.');
      return localAuth.resetPassword(emailValue, localNewPassword);
    },
    async updatePassword(next, current) {
      if (supabaseApi.enabled) return supabaseApi.updatePassword(next);
      return localAuth.changePassword(current, next);
    },
    async getProfile(user) {
      if (supabaseApi.enabled) {
        const rows = await supabaseApi.selectById('profiles', 'id', user.id);
        if (rows.length) return rows[0];
        const profile = defaultProfile(user);
        const inserted = await supabaseApi.insert('profiles', profile);
        return Array.isArray(inserted) ? inserted[0] : profile;
      }
      return localAuth.getProfile(user.id);
    },
    async updateProfile(user, patch) {
      const clean = { ...patch, updated_at: localDateTime() };
      if (supabaseApi.enabled) {
        const rows = await supabaseApi.update('profiles', user.id, clean);
        return Array.isArray(rows) && rows.length ? rows[0] : { ...MDR.state.profile, ...clean };
      }
      return localAuth.saveProfile({ ...localAuth.getProfile(user.id), ...clean });
    },
    subscribe(handler) {
      if (supabaseApi.enabled) {
        return MDR.on('mdr:auth', handler);
      }
      return localAuth.subscribe(handler);
    },
  };

  /* -------------------------------------------------------------------- store */
  const store = {
    mode: supabaseApi.enabled ? 'supabase' : 'local',
    async loadAll(user) {
      if (!user) return emptyData();
      if (supabaseApi.enabled) {
        const results = await Promise.all(TABLES.map((table) => supabaseApi.select(table)));
        return TABLES.reduce((acc, table, i) => { acc[table] = results[i] || []; return acc; }, emptyData());
      }
      return localAuth.readData(user.id);
    },
    async create(table, values) {
      const user = MDR.state.user || await MDR.auth.currentUser();
      if (!user) throw new Error('You must be signed in.');
      const now = new Date().toISOString();
      const row = { ...values, id: values.id || uid(), user_id: user.id, created_at: values.created_at || now };
      if (!NO_UPDATED_AT.has(table)) row.updated_at = values.updated_at || now;
      if (supabaseApi.enabled) {
        const inserted = await supabaseApi.insert(table, row);
        const saved = Array.isArray(inserted) ? inserted[0] : inserted;
        MDR.emit('mdr:data');
        return saved;
      }
      const data = localAuth.readData(user.id);
      data[table] = [row, ...(data[table] || [])];
      localAuth.writeData(user.id, data);
      return row;
    },
    async update(table, id, patch) {
      const user = MDR.state.user || await MDR.auth.currentUser();
      if (!user) throw new Error('You must be signed in.');
      const changes = { ...patch };
      if (!NO_UPDATED_AT.has(table)) changes.updated_at = new Date().toISOString();
      if (supabaseApi.enabled) {
        const rows = await supabaseApi.update(table, id, changes);
        MDR.emit('mdr:data');
        return Array.isArray(rows) ? rows[0] : rows;
      }
      const data = localAuth.readData(user.id);
      const row = (data[table] || []).find((item) => item.id === id);
      if (!row) throw new Error('Record not found.');
      Object.assign(row, changes);
      localAuth.writeData(user.id, data);
      return row;
    },
    async remove(table, id) {
      const user = MDR.state.user || await MDR.auth.currentUser();
      if (!user) throw new Error('You must be signed in.');
      if (supabaseApi.enabled) {
        await supabaseApi.remove(table, id);
        MDR.emit('mdr:data');
        return;
      }
      const data = localAuth.readData(user.id);
      data[table] = (data[table] || []).filter((item) => item.id !== id);
      localAuth.writeData(user.id, data);
    },
    async insertNotification(notification) {
      const user = MDR.state.user || await MDR.auth.currentUser();
      if (!user) return null;
      const row = { ...notification, user_id: user.id, read: false };
      if (supabaseApi.enabled) {
        const saved = await supabaseApi.insertNotification(row);
        MDR.emit('mdr:data');
        return saved;
      }
      const data = localAuth.readData(user.id);
      if (row.dedupe_key && (data.notifications || []).some((item) => item.dedupe_key === row.dedupe_key)) return null;
      const created = { ...row, id: uid(), created_at: new Date().toISOString() };
      data.notifications = [created, ...(data.notifications || [])];
      localAuth.writeData(user.id, data);
      return created;
    },
    async notify(input) {
      const user = MDR.state.user || await MDR.auth.currentUser();
      if (!user) return null;
      return this.insertNotification({ ...input, user_id: user.id });
    },
    async markRead(id, read = true) { return this.update('notifications', id, { read }); },
    async markAllRead() {
      const unread = (MDR.state.data.notifications || []).filter((item) => !item.read);
      await Promise.all(unread.map((item) => this.markRead(item.id, true)));
      MDR.emit('mdr:data');
    },
    async refresh() {
      const user = await MDR.auth.currentUser();
      MDR.state.user = user;
      if (!user) { MDR.state.profile = null; MDR.state.data = emptyData(); return; }
      const [profile, data] = await Promise.all([MDR.auth.getProfile(user), this.loadAll(user)]);
      MDR.state.profile = profile;
      MDR.state.data = data;
    },
    subscribeData(handler) {
      const storage = (event) => {
        if (!event.key || event.key.startsWith('mdr_local_data_') || event.key.startsWith('mdr_local_profile_')) handler();
      };
      window.addEventListener('storage', storage);
      window.addEventListener('mdr:data', handler);
      const onVisible = () => { if (!document.hidden) handler(); };
      document.addEventListener('visibilitychange', onVisible);
      return () => {
        window.removeEventListener('storage', storage);
        window.removeEventListener('mdr:data', handler);
        document.removeEventListener('visibilitychange', onVisible);
      };
    },
  };
  MDR.store = store;

  /* ---------------------------------------------------------------- analytics */
  function taskStats(tasks, today = localDate()) {
    const completed = tasks.filter((t) => t.completed).length;
    const dueToday = tasks.filter((t) => t.due_date === today);
    const doneToday = dueToday.filter((t) => t.completed).length;
    return {
      total: tasks.length, completed, pending: tasks.length - completed,
      dueToday: dueToday.length, doneToday, productivity: percent(doneToday, dueToday.length),
      overall: percent(completed, tasks.length),
      overdue: tasks.filter((t) => !t.completed && t.due_date && t.due_date < today).length,
    };
  }
  function activityStats(activities, today = localDate()) {
    const todayItems = sortBy(activities.filter((a) => a.date === today), (a) => a.start_time);
    return {
      total: activities.length, today: todayItems, completedToday: todayItems.filter((a) => a.completed).length,
      upcoming: sortBy(activities.filter((a) => a.date >= today && !a.completed), (a) => `${a.date}${a.start_time}`),
    };
  }
  function dailyProductivity(tasks, days = 14, end = localDate()) {
    return Array.from({ length: days }, (_, i) => {
      const date = addDaysISO(end, i - (days - 1));
      const rows = tasks.filter((t) => t.due_date === date);
      const completed = rows.filter((t) => t.completed).length;
      return { date, label: parseDateOnly(date).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3), completed, pending: rows.length - completed, percentage: percent(completed, rows.length) };
    });
  }
  function weeklyCompletion(tasks, weeks = 8, end = localDate()) {
    return Array.from({ length: weeks }, (_, i) => {
      const last = addDaysISO(end, -i * 7);
      const start = addDaysISO(last, -6);
      const rows = tasks.filter((t) => t.due_date && t.due_date >= start && t.due_date <= last);
      const completed = rows.filter((t) => t.completed).length;
      return { label: `W${i + 1}`, start, end: last, completed, pending: rows.length - completed, percentage: percent(completed, rows.length) };
    }).reverse();
  }
  function monthlyProductivity(tasks, year, month) {
    const total = daysInMonth(year, month);
    return Array.from({ length: total }, (_, i) => {
      const date = `${year}-${pad(month + 1)}-${pad(i + 1)}`;
      const rows = tasks.filter((t) => t.due_date === date);
      const completed = rows.filter((t) => t.completed).length;
      return { day: i + 1, date, completed, pending: rows.length - completed, percentage: percent(completed, rows.length) };
    });
  }
  function categoryDistribution(tasks) {
    const counts = {};
    tasks.forEach((task) => { counts[task.category] = (counts[task.category] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }
  function habitCompletionRate(habits, completions, days = 7, end = localDate()) {
    const active = (habits || []).filter((h) => !h.archived);
    const possible = active.length * days;
    const dates = Array.from({ length: days }, (_, i) => addDaysISO(end, i - (days - 1)));
    const keys = new Set(completions.map((c) => `${c.habit_id}:${c.date}`));
    const done = active.reduce((sum, habit) => sum + dates.filter((date) => keys.has(`${habit.id}:${date}`)).length, 0);
    return { done, possible, percentage: percent(done, possible), active };
  }
  function habitWeekly(habits, completions, end = localDate()) {
    const active = (habits || []).filter((h) => !h.archived);
    const keys = new Set(completions.map((c) => `${c.habit_id}:${c.date}`));
    return rangeForWeek(end, MDR.state.profile?.week_start || 'monday').map((date) => {
      const done = active.filter((habit) => keys.has(`${habit.id}:${date}`)).length;
      return { date, label: parseDateOnly(date).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3), done, total: active.length, percentage: percent(done, active.length) };
    });
  }
  function habitStreak(habitId, completions, today = localDate()) {
    const dates = new Set(completions.filter((c) => c.habit_id === habitId).map((c) => c.date));
    let cursor = dates.has(today) ? today : addDaysISO(today, -1);
    let streak = 0;
    while (dates.has(cursor)) { streak += 1; cursor = addDaysISO(cursor, -1); }
    return streak;
  }
  function habitMonthly(habitId, completions, year, month) {
    const dates = new Set(completions.filter((c) => c.habit_id === habitId).map((c) => c.date));
    return Array.from({ length: daysInMonth(year, month) }, (_, i) => {
      const date = `${year}-${pad(month + 1)}-${pad(i + 1)}`;
      return { day: i + 1, date, done: dates.has(date) };
    });
  }
  function exportData(data) {
    return JSON.stringify({ exported_at: new Date().toISOString(), ...data }, null, 2);
  }
  MDR.analytics = {
    taskStats, activityStats, dailyProductivity, weeklyCompletion, monthlyProductivity,
    categoryDistribution, habitCompletionRate, habitWeekly, habitStreak, habitMonthly, exportData,
  };

  /* -------------------------------------------------------------- notifications */
  const notifications = {
    supported() { return typeof window.Notification !== 'undefined'; },
    permission() { return this.supported() ? Notification.permission : 'unsupported'; },
    async request() {
      if (!this.supported()) return 'unsupported';
      if (Notification.permission === 'granted') return 'granted';
      try { return await Notification.requestPermission(); } catch (_) { return Notification.permission; }
    },
    async show(title, body, tag) {
      if (this.permission() !== 'granted') return;
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          const registration = await navigator.serviceWorker.ready;
          await registration.showNotification(title, { body, tag, icon: './icons/icon.svg', badge: './icons/icon.svg' });
          return;
        }
        new Notification(title, { body, tag, icon: './icons/icon.svg' });
      } catch (_) { /* browser notifications are best effort */ }
    },
    registerServiceWorker() {
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
    },
    async runCheck(minutesAgo = 0) {
      const { user, profile, data } = MDR.state;
      const result = { sent: 0, errors: [] };
      if (!user || !profile || !profile.notifications_enabled) return result;
      const now = Date.now() + minutesAgo * 60000;
      const existing = new Set((data.notifications || []).filter((n) => n.dedupe_key).map((n) => n.dedupe_key));
      const stamp = () => new Date().toISOString();

      for (const reminder of data.reminders || []) {
        if (!reminder.enabled || reminder.notified_at) continue;
        const lead = reminder.reference_type === 'custom' ? 0 : Number(profile.reminder_lead_minutes || 0);
        const due = new Date(reminder.remind_at).getTime() - lead * 60000;
        if (Number.isNaN(due) || due > now) continue;
        const key = `reminder:${reminder.id}`;
        if (existing.has(key)) {
          await store.update('reminders', reminder.id, { notified_at: stamp() });
          continue;
        }
        const body = reminder.message || `Reminder for ${formatTime((reminder.remind_at || '').slice(11, 16), profile.time_format)}`;
        try {
          const created = await store.notify({
            title: reminder.title, body, type: 'reminder', reference_id: reminder.reference_id || null, dedupe_key: key,
          });
          await store.update('reminders', reminder.id, { notified_at: stamp() });
          if (created && profile.browser_notifications) await this.show(reminder.title, reminder.message || 'You have a reminder.', key);
          existing.add(key);
          result.sent += 1;
        } catch (error) { result.errors.push(error.message || String(error)); }
      }

      if (profile.due_alerts_enabled) {
        for (const task of data.tasks || []) {
          if (task.completed || !task.due_date || !task.due_time) continue;
          const due = combineDateTime(task.due_date, task.due_time);
          if (!due || due.getTime() > now) continue;
          const key = `overdue:${task.id}:${task.due_date}`;
          if (existing.has(key)) continue;
          try {
            const created = await store.notify({
              title: 'Task is overdue',
              body: `“${task.title}” was due ${formatTime(task.due_time, profile.time_format)}.`,
              type: 'overdue', reference_id: task.id, dedupe_key: key,
            });
            if (created && profile.browser_notifications) await this.show('Task is overdue', `“${task.title}” was due.`, key);
            existing.add(key);
            result.sent += 1;
          } catch (error) { result.errors.push(error.message || String(error)); }
        }
      }
      return result;
    },
  };
  MDR.notifications = notifications;
  MDR.state.backendMode = store.mode;

})(window.MDR);
