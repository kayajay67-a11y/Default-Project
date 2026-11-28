/* Application shell, hash routing, theme, scheduler and bootstrap. */
window.MDR = window.MDR || {};
(function (MDR) {
  'use strict';

  const root = document.getElementById('root');
  const UI = MDR.ui, U = MDR.util;
  const timers = new Set();
  MDR.addTimer = (id) => { timers.add(id); return id; };
  MDR.clearTimers = () => { timers.forEach((id) => { clearInterval(id); clearTimeout(id); }); timers.clear(); };

  const validSections = new Set(MDR.constants.NAV_ITEMS.map((item) => item.id));
  let refreshInFlight = null;
  let refreshQueued = false;
  let schedulerRunning = false;
  let schedulerStarted = false;

  function currentRoute() {
    const raw = String(window.location.hash || '').replace(/^#\/?/, '');
    const [rawSection, rawQuery = ''] = raw.split('?');
    const section = validSections.has(rawSection) ? rawSection : (rawSection === 'auth' ? 'auth' : 'dashboard');
    const params = new URLSearchParams(rawQuery);
    return { section, params };
  }
  function applyTheme() {
    const theme = MDR.state.profile?.theme || 'system';
    const dark = theme === 'dark' || (theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0b1020' : '#1e2a5a');
  }
  async function patchProfile(patch) {
    if (!MDR.state.user) return;
    await MDR.auth.updateProfile(MDR.state.user, patch);
    await MDR.refresh();
  }
  MDR.patchProfile = patchProfile;

  MDR.refresh = function refresh() {
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = (async () => {
      try {
        await MDR.store.refresh();
        MDR.state.loading = false;
        MDR.render();
      } catch (error) {
        MDR.state.loading = false;
        MDR.state.message = error.message || 'Could not load your data.';
        MDR.render();
      } finally {
        refreshInFlight = null;
      }
      MDR.runScheduler();
    })();
    return refreshInFlight;
  };
  function scheduleRefresh() {
    if (refreshQueued) return;
    refreshQueued = true;
    window.setTimeout(async () => { refreshQueued = false; await MDR.refresh(); }, 80);
  }

  MDR.navigate = function navigate(target) {
    const value = String(target || 'dashboard').replace(/^#\/?/, '');
    const [section, query = ''] = value.split('?');
    const hash = `#/${section}${query ? `?${query}` : ''}`;
    if (window.location.hash === hash) handleRoute();
    else window.location.hash = hash;
  };

  function navButton(item, mobile = false) {
    const active = MDR.state.section === item.id;
    return `<button class="${mobile ? '' : 'nav-btn'} ${active ? 'active' : ''}" data-nav-shell="${item.id}" type="button">${UI.icon(item.icon, mobile ? 18 : 18)}<span>${U.escapeHtml(mobile ? item.label.replace('My ', '') : item.label)}</span></button>`;
  }
  function shell(section) {
    const unread = (MDR.state.data.notifications || []).filter((item) => !item.read).length;
    const count = unread ? (unread > 9 ? '9+' : String(unread)) : '';
    const avatar = MDR.state.profile?.avatar_url;
    const initials = (MDR.state.profile?.full_name || MDR.state.user?.email || '?')
      .split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
    const currentTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    return `<div class="app-shell">
      <aside class="sidebar">
        <div class="brand"><span class="brand-mark">${UI.icon('calendar', 20)}</span><div><div class="brand-name">My Daily Routine</div><div class="brand-tag">Plan · Focus · Grow</div></div></div>
        <nav class="side-nav" aria-label="Main navigation">${MDR.constants.NAV_ITEMS.map((item) => navButton(item)).join('')}</nav>
        <div class="side-quote"><strong>${UI.icon('sparkles', 14)} Make today count</strong><span>Small steps, every day, add up to real progress.</span></div>
      </aside>
      <div class="main-wrap">
        <header class="topbar">
          <button class="btn-icon menu-toggle" data-menu-toggle type="button" aria-label="Open navigation">${UI.icon('menu', 18)}</button>
          <div class="topbar-spacer"></div>
          <div class="top-actions">
            <span class="badge hide-sm">${U.escapeHtml(MDR.store.mode)} mode</span>
            <button class="btn-icon" data-theme-toggle type="button" aria-label="Toggle theme" title="Toggle light/dark theme">${UI.icon(currentTheme === 'dark' ? 'sun' : 'moon', 17)}</button>
            <button class="btn-icon notification-toggle" data-notification-toggle type="button" aria-label="Notifications">
              ${UI.icon('bell', 17)}${count ? `<span class="notification-count">${count}</span>` : ''}
            </button>
            <button class="avatar-button" data-nav-shell="settings" type="button" aria-label="Settings">${avatar ? `<img src="${U.escapeHtml(avatar)}" alt="Profile">` : `<span>${U.escapeHtml(initials)}</span>`}</button>
          </div>
        </header>
        <main id="page-content"></main>
      </div>
      <nav class="mobile-nav" aria-label="Mobile navigation">${MDR.constants.NAV_ITEMS.slice(0, 5).map((item) => navButton(item, true)).join('')}</nav>
      ${MDR.state.drawerOpen ? `<div class="drawer-backdrop" data-drawer-close></div><div class="drawer">
        <div class="brand"><span class="brand-mark">${UI.icon('calendar', 20)}</span><div class="brand-name">My Daily Routine</div></div>
        <nav class="side-nav" aria-label="Drawer navigation">${MDR.constants.NAV_ITEMS.map((item) => navButton(item)).join('')}</nav>
        <button class="btn btn-secondary" data-drawer-close>Close menu</button>
      </div>` : ''}
    </div>`;
  }

  function wireShell(node) {
    node.querySelectorAll('[data-nav-shell]').forEach((button) => button.addEventListener('click', () => {
      MDR.state.drawerOpen = false;
      MDR.navigate(button.dataset.navShell);
    }));
    node.querySelector('[data-menu-toggle]')?.addEventListener('click', () => { MDR.state.drawerOpen = true; MDR.render(); });
    node.querySelectorAll('[data-drawer-close]').forEach((button) => button.addEventListener('click', () => { MDR.state.drawerOpen = false; MDR.render(); }));
    node.querySelector('[data-notification-toggle]')?.addEventListener('click', () => UI.toggleNotificationPanel());
    node.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      patchProfile({ theme: next }).catch((error) => UI.toast(error.message || 'Could not save theme.', 'error'));
    });
  }

  MDR.render = function render() {
    if (!root) return;
    applyTheme();
    const route = currentRoute();
    MDR.state.section = route.section;
    if (route.section === 'auth' && route.params.get('mode')) MDR.state.authMode = route.params.get('mode');
    if (MDR.state.loading) {
      root.innerHTML = `<div class="auth-page"><div class="card card-pad center"><span class="brand-mark" style="margin:0 auto 14px">${UI.icon('refresh', 20)}</span><h1>Loading…</h1><p class="muted">Preparing your workspace.</p></div></div>`;
      return;
    }
    if (!MDR.state.user || route.section === 'auth') {
      root.innerHTML = MDR.pages.auth.render();
      MDR.pages.auth.mount(root);
      return;
    }
    root.innerHTML = shell(route.section);
    wireShell(root);
    const main = root.querySelector('#page-content');
    const page = MDR.pages[route.section] || MDR.pages.dashboard;
    main.innerHTML = page.render();
    page.mount(main);
  };

  function handleRoute() {
    const route = currentRoute();
    const isNew = route.params.get('new') === '1';
    if (route.params.get('mode')) MDR.state.authMode = route.params.get('mode');
    UI.closeModal();
    const panel = document.getElementById('notification-panel');
    if (panel) panel.hidden = true;
    MDR.render();
    if (isNew && MDR.state.user) {
      window.setTimeout(() => {
        const page = MDR.pages[route.section];
        if (page?.openCreate) page.openCreate();
      }, 0);
    }
  }

  MDR.runScheduler = async function runScheduler() {
    if (schedulerRunning || !MDR.state.user || MDR.state.loading) return;
    schedulerRunning = true;
    try {
      const result = await MDR.notifications.runCheck();
      if (result.sent) UI.toast(`${result.sent} new alert${result.sent === 1 ? '' : 's'}.`, 'info');
    } catch (error) {
      /* Background checking must never interrupt the app. */
      console.warn('Reminder check failed:', error);
    } finally {
      schedulerRunning = false;
    }
  };
  function startScheduler() {
    if (schedulerStarted) return;
    schedulerStarted = true;
    MDR.addTimer(window.setInterval(() => MDR.runScheduler(), 20000));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) MDR.runScheduler(); });
    window.addEventListener('focus', () => MDR.runScheduler());
    window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
      if ((MDR.state.profile?.theme || 'system') === 'system') applyTheme();
    });
  }

  async function init() {
    MDR.notifications.registerServiceWorker();
    UI.renderNotificationPanel();
    if (MDR.supabaseApi.fromRecoveryHash(window.location.hash)) {
      MDR.state.authMode = 'reset';
      window.location.hash = '#/auth?mode=reset';
    }
    MDR.on('mdr:render', () => MDR.render());
    window.addEventListener('hashchange', handleRoute);
    document.addEventListener('click', (event) => {
      const panel = document.getElementById('notification-panel');
      if (!panel || panel.hidden) return;
      if (event.target.closest('#notification-panel') || event.target.closest('[data-notification-toggle]')) return;
      panel.hidden = true;
    });
    MDR.auth.subscribe(() => scheduleRefresh());
    MDR.store.subscribeData(() => scheduleRefresh());
    MDR.render();
    await MDR.refresh();
    startScheduler();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window.MDR);
