/* Shared UI helpers: icons, modals, toasts, notification center and SVG charts. */
window.MDR = window.MDR || {};
(function (MDR) {
  'use strict';

  const esc = MDR.util.escapeHtml;
  const P = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    checklist: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    note: '<path d="M5 3h14v18H5z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21h-4v-.1A1.7 1.7 0 0 0 8.9 19a1.7 1.7 0 0 0-1.9.3l-.1.1-2.8-2.8.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3v-4h.1A1.7 1.7 0 0 0 5 8.9a1.7 1.7 0 0 0-.3-1.9l-.1-.1 2.8-2.8.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6V3h4v.1A1.7 1.7 0 0 0 15.1 5a1.7 1.7 0 0 0 1.9-.3l.1-.1 2.8 2.8-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1H21v4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    filter: '<path d="M4 5h16l-6 7v6l-4 2v-8z"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6"/><path d="M10 11v6M14 11v6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 17v3h16v-3"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="m3 3 18 18"/><path d="M10.6 10.6a3 3 0 0 0 4.2 4.2"/><path d="M9.9 5.2A10 10 0 0 1 12 5c6 0 10 7 10 7a16 16 0 0 1-2.2 3.2M6.3 6.3A16 16 0 0 0 2 12s4 7 10 7a10 10 0 0 0 3.5-.6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    alert: '<path d="M12 3 2 21h20z"/><path d="M12 9v5M12 18h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    pin: '<path d="M12 17v5"/><path d="M9 3h6l-1 6 3 3H7l3-3z"/>',
    sparkles: '<path d="m12 3 1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5z"/><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>',
    monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    link: '<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    infoCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    shield: '<path d="M12 3 5 6v6c0 5 3 8 7 9 4-1 7-4 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    bellRing: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4M2 4l2 2M22 4l-2 2"/>',
    plusCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  };

  function icon(name, size = 18) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.info}</svg>`;
  }

  function field(label, control, options = {}) {
    const hint = options.hint ? `<span class="tiny muted">${esc(options.hint)}</span>` : '';
    return `<div class="field ${options.full ? 'full' : ''}"><label>${esc(label)}</label>${control}${hint}</div>`;
  }
  function input(name, value = '', type = 'text', attrs = '') {
    return `<input class="input" name="${esc(name)}" type="${type}" value="${esc(value)}" ${attrs}>`;
  }
  function textarea(name, value = '', rows = 4, attrs = '') {
    return `<textarea class="textarea" name="${esc(name)}" rows="${rows}" ${attrs}>${esc(value)}</textarea>`;
  }
  function select(name, options, selected = '', attrs = '') {
    return `<select class="select" name="${esc(name)}" ${attrs}>${options.map((option) => {
      const value = typeof option === 'object' ? option.value : option;
      const label = typeof option === 'object' ? option.label : option;
      return `<option value="${esc(value)}" ${String(value) === String(selected) ? 'selected' : ''}>${esc(label)}</option>`;
    }).join('')}</select>`;
  }
  function checkbox(name, label, checked = false, attrs = '') {
    return `<label class="checkbox-row"><input type="checkbox" name="${esc(name)}" ${checked ? 'checked' : ''} ${attrs}> <span>${esc(label)}</span></label>`;
  }
  function banner(message, type = 'error') {
    return message ? `<div class="${type}-banner">${icon(type === 'error' ? 'alert' : 'info', 16)}<span>${esc(message)}</span></div>` : '';
  }
  function empty(title, text, action = '') {
    return `<div class="empty"><strong>${esc(title)}</strong><span>${esc(text)}</span>${action ? `<div class="mt-2">${action}</div>` : ''}</div>`;
  }

  let toastTimer = 0;
  function toast(message, type = 'success') {
    const root = MDR.util.byId('toast-root');
    if (!root) return;
    const node = document.createElement('div');
    node.className = `toast ${type}`;
    node.textContent = message;
    root.appendChild(node);
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => node.remove(), 4200);
  }

  function closeModal() {
    const root = MDR.util.byId('modal-root');
    if (root) root.innerHTML = '';
  }
  function openModal({ title, body, actions, wide = false }) {
    const root = MDR.util.byId('modal-root');
    if (!root) return null;
    root.innerHTML = `<div class="modal-backdrop"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><h2>${esc(title)}</h2><button class="btn-icon" type="button" data-modal-close aria-label="Close dialog">${icon('x', 16)}</button></div>
      <div class="modal-body">${body}</div>
      ${actions ? `<div class="modal-actions">${actions}</div>` : ''}
    </div></div>`;
    root.querySelector('.modal-backdrop').addEventListener('mousedown', (event) => {
      if (event.target.classList.contains('modal-backdrop')) closeModal();
    });
    root.querySelectorAll('[data-modal-close]').forEach((node) => node.addEventListener('click', closeModal));
    return root.querySelector('.modal');
  }
  function formModal({ title, body, submitLabel = 'Save', wide = false, onSubmit, onOpen }) {
    const formId = `mdr-form-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const actions = `<button class="btn btn-secondary" type="button" data-modal-close>Cancel</button>
      <button class="btn btn-primary" type="submit" form="${formId}">${esc(submitLabel)}</button>`;
    const modal = openModal({ title, body: `<form id="${formId}" class="stack" data-modal-form>${body}<div data-form-error></div></form>`, actions, wide });
    if (!modal) return null;
    const form = modal.querySelector('[data-modal-form]');
    if (onOpen) onOpen(form);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = modal.querySelector('[type="submit"]');
      const errorSlot = form.querySelector('[data-form-error]');
      errorSlot.innerHTML = '';
      if (button) button.disabled = true;
      try {
        const values = {};
        new FormData(form).forEach((value, key) => {
          if (key.endsWith('[]')) {
            const clean = key.slice(0, -2);
            values[clean] = [...(values[clean] || []), value];
          } else values[key] = value;
        });
        form.querySelectorAll('input[type="checkbox"]').forEach((box) => { values[box.name] = box.checked; });
        const result = await onSubmit(values, form);
        if (result !== false) closeModal();
      } catch (error) {
        errorSlot.innerHTML = banner(error.message || 'Could not save. Please try again.');
      } finally {
        if (button) button.disabled = false;
      }
    });
    return modal;
  }
  function confirm(title, message, onConfirm, options = {}) {
    const actions = `<button class="btn btn-secondary" type="button" data-modal-close>Cancel</button>
      <button class="btn ${options.danger === false ? 'btn-primary' : 'btn-danger'}" type="button" data-confirm>${esc(options.confirmLabel || 'Confirm')}</button>`;
    const modal = openModal({ title, body: `<p class="muted">${esc(message)}</p>`, actions });
    if (!modal) return;
    modal.querySelector('[data-confirm]').addEventListener('click', async (event) => {
      event.currentTarget.disabled = true;
      try { await onConfirm(); closeModal(); }
      catch (error) { toast(error.message || 'Action failed.', 'error'); event.currentTarget.disabled = false; }
    });
  }

  function renderNotificationPanel() {
    const panel = MDR.util.byId('notification-panel');
    if (!panel) return;
    const notifications = MDR.state.data.notifications || [];
    panel.innerHTML = `<div class="card">
      <div class="card-head card-pad"><h2>Notifications</h2><button class="btn btn-secondary btn-icon" data-panel-mark aria-label="Mark all read">${icon('check', 16)}</button></div>
      <div>
        ${notifications.length ? notifications.slice(0, 30).map((item) => `
          <div class="notification-item ${item.read ? '' : 'unread'}" data-notification="${esc(item.id)}">
            <span class="dot"></span><div class="grow"><div class="bold">${esc(item.title)}</div><div class="small muted">${esc(item.body)}</div><div class="tiny muted mt-1">${esc(MDR.util.formatRelative(item.created_at, MDR.state.profile?.time_format))}</div></div>
          </div>`).join('') : empty('Nothing new', 'Alerts from reminders and overdue tasks will appear here.')}
      </div>
      <div class="card-pad"><button class="btn btn-secondary" data-panel-manage>Manage reminders</button></div>
    </div>`;
    panel.querySelector('[data-panel-mark]')?.addEventListener('click', async () => {
      await MDR.store.markAllRead(); toast('All notifications marked as read.');
    });
    panel.querySelector('[data-panel-manage]')?.addEventListener('click', () => { panel.hidden = true; MDR.navigate('reminders'); });
    panel.querySelectorAll('[data-notification]').forEach((node) => node.addEventListener('click', async () => {
      const item = (MDR.state.data.notifications || []).find((n) => n.id === node.dataset.notification);
      if (!item) return;
      if (!item.read) await MDR.store.markRead(item.id);
      panel.hidden = true;
      MDR.navigate(item.type === 'overdue' ? 'tasks' : item.type === 'reminder' ? 'reminders' : 'dashboard');
    }));
  }
  function toggleNotificationPanel() {
    const panel = MDR.util.byId('notification-panel');
    if (!panel) return;
    if (panel.hidden) renderNotificationPanel();
    panel.hidden = !panel.hidden;
  }

  /* ------------------------------------------------------------------- charts */
  const svgOpen = (w, h, title) => `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>`;
  function gridLines(w, h, ticks = 4) {
    return Array.from({ length: ticks + 1 }, (_, i) => {
      const y = 22 + (h - 50) * (i / ticks);
      return `<line x1="34" y1="${y}" x2="${w - 8}" y2="${y}" stroke="var(--border)" stroke-width="1"/><text x="28" y="${y + 3}" text-anchor="end" font-size="9" fill="var(--muted)">${100 - i * (100 / ticks)}%</text>`;
    }).join('');
  }
  function barChart(rows, options = {}) {
    const w = 600, h = 200, key = options.key || 'percentage', label = options.label || 'label';
    const color = options.color || 'var(--navy-600)';
    const max = options.max || Math.max(100, ...rows.map((r) => Number(r[key]) || 0));
    const inner = w - 46, slot = inner / Math.max(rows.length, 1), bw = Math.max(4, slot * 0.6);
    return `<div class="chart">${svgOpen(w, h, options.title || 'Chart')}${gridLines(w, h)}
      ${rows.map((row, i) => {
        const value = Number(row[key]) || 0;
        const barH = Math.max(0, (h - 50) * (value / max));
        const x = 40 + i * slot + (slot - bw) / 2;
        return `<rect x="${x}" y="${22 + (h - 50) - barH}" width="${bw}" height="${barH}" rx="3" fill="${color}"><title>${esc(row[label])}: ${value}${options.suffix || '%'}</title></rect>
          <text x="${x + bw / 2}" y="${h - 10}" text-anchor="middle" font-size="9" fill="var(--muted)">${esc(String(row[label]).slice(0, 4))}</text>`;
      }).join('')}</svg></div>`;
  }
  function stackedBarChart(rows, series, options = {}) {
    const w = 600, h = 200, inner = w - 46, slot = inner / Math.max(rows.length, 1), bw = Math.max(6, slot * 0.55);
    const max = Math.max(1, ...rows.map((row) => series.reduce((sum, s) => sum + (Number(row[s.key]) || 0), 0)));
    return `<div class="chart">${svgOpen(w, h, options.title || 'Stacked chart')}${gridLines(w, h)}
      ${rows.map((row, i) => {
        const x = 40 + i * slot + (slot - bw) / 2;
        let y = 22 + (h - 50);
        const bars = series.map((s) => {
          const value = Number(row[s.key]) || 0;
          const barH = (h - 50) * (value / max);
          y -= barH;
          return `<rect x="${x}" y="${y}" width="${bw}" height="${barH}" fill="${s.color}"><title>${esc(row.label)} ${esc(s.label)}: ${value}</title></rect>`;
        }).join('');
        return `${bars}<text x="${x + bw / 2}" y="${h - 10}" text-anchor="middle" font-size="9" fill="var(--muted)">${esc(row.label)}</text>`;
      }).join('')}</svg>
      <div class="chart-legend">${series.map((s) => `<span><i class="legend-dot" style="background:${s.color}"></i>${esc(s.label)}</span>`).join('')}</div></div>`;
  }
  function lineChart(rows, options = {}) {
    const w = 600, h = 200, key = options.key || 'percentage';
    const inner = w - 46, bottom = h - 28, slot = inner / Math.max(rows.length - 1, 1);
    const points = rows.map((row, i) => [40 + i * slot, bottom - (Number(row[key]) || 0) / 100 * (h - 50)]);
    const line = points.map((p) => `${p[0]},${p[1]}`).join(' ');
    const area = `40,${bottom} ${line} ${40 + inner},${bottom}`;
    return `<div class="chart">${svgOpen(w, h, options.title || 'Line chart')}${gridLines(w, h)}
      <polygon points="${area}" fill="rgba(52,72,168,.12)"/>
      <polyline points="${line}" fill="none" stroke="var(--navy-600)" stroke-width="2.5" stroke-linejoin="round"/>
      ${points.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="var(--navy-600)"><title>${esc(rows[i].label || rows[i].day)}: ${rows[i][key]}%</title></circle>`).join('')}
      ${rows.map((row, i) => (i % Math.max(1, Math.ceil(rows.length / 10)) === 0 ? `<text x="${points[i][0]}" y="${h - 8}" text-anchor="middle" font-size="9" fill="var(--muted)">${esc(row.label || row.day)}</text>` : '')).join('')}
    </svg></div>`;
  }
  function pieChart(segments, options = {}) {
    const total = segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
    if (!total) return empty('No data yet', options.emptyText || 'Add records to see this chart.');
    const radius = 60, circumference = 2 * Math.PI * radius;
    let offset = 0;
    const circles = segments.map((segment) => {
      const fraction = (Number(segment.value) || 0) / total;
      const length = fraction * circumference;
      const circle = `<circle cx="90" cy="90" r="${radius}" fill="none" stroke="${segment.color || '#64748b'}" stroke-width="26"
        stroke-dasharray="${length - 1} ${circumference - length + 1}" stroke-dashoffset="${-offset}" transform="rotate(-90 90 90)"><title>${esc(segment.name)}: ${segment.value}</title></circle>`;
      offset += length;
      return circle;
    }).join('');
    return `<div class="chart">${svgOpen(180, 180, options.title || 'Distribution')}${circles}
      <text x="90" y="86" text-anchor="middle" font-size="20" font-weight="800" fill="var(--text)">${total}</text>
      <text x="90" y="103" text-anchor="middle" font-size="10" fill="var(--muted)">${esc(options.centerLabel || 'total')}</text></svg>
      <div class="chart-legend">${segments.map((s) => `<span><i class="legend-dot" style="background:${s.color || '#64748b'}"></i>${esc(s.name)} · ${s.value}</span>`).join('')}</div></div>`;
  }
  function radialChart(percentage, label = 'Complete') {
    const radius = 60, circumference = 2 * Math.PI * radius, length = circumference * (percentage / 100);
    return `<div class="chart">${svgOpen(180, 180, label)}
      <circle cx="90" cy="90" r="${radius}" fill="none" stroke="var(--border)" stroke-width="16"/>
      <circle cx="90" cy="90" r="${radius}" fill="none" stroke="var(--navy-600)" stroke-width="16" stroke-linecap="round"
        stroke-dasharray="${length} ${circumference - length}" transform="rotate(-90 90 90)"/>
      <text x="90" y="88" text-anchor="middle" font-size="26" font-weight="850" fill="var(--text)">${percentage}%</text>
      <text x="90" y="106" text-anchor="middle" font-size="10" fill="var(--muted)">${esc(label)}</text></svg></div>`;
  }

  MDR.ui = {
    icon, field, input, textarea, select, checkbox, banner, empty, toast,
    openModal, closeModal, formModal, confirm, renderNotificationPanel, toggleNotificationPanel,
    barChart, stackedBarChart, lineChart, pieChart, radialChart,
  };
})(window.MDR);
