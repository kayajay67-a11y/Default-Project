# My Daily Routine

A complete, responsive productivity app built with **plain HTML, CSS and JavaScript**. There is no Node.js, npm, TypeScript, React, Vite, Tailwind, bundler or package install step.

Every statistic is calculated from real records — there is no demo user, fake data or decorative button.

## Features

- **Dashboard** — live clock, greeting, task stats, streaks, productivity charts, today’s schedule and priority tasks.
- **My Schedule** — day navigation, chronological time blocks, overlap warnings and completion status.
- **Tasks** — create, edit, complete, delete, search, filter and sort tasks with due date/time, priority, category and tags.
- **Calendar** — day, week and month views built from tasks and activities, with quick creation and week-start preferences.
- **Habits** — icon/color habits, weekly targets, streaks, monthly check-in grids and archiving.
- **Reminders** — linked tasks/activities, in-app notification center, browser notifications and overdue task alerts.
- **Notes** — pinned notes, categories, colors, search and card-based editing.
- **Analytics** — daily/weekly/monthly productivity, category distribution, task status, activity stats and habit consistency heatmaps.
- **Settings** — avatar, theme, time format, week start, notification preferences, password change, JSON export and sign out.
- **Auth & isolation** — sign up, sign in, sign out, password reset, hashed local passwords and Supabase row-level security.
- **PWA/offline shell** — installable manifest, service worker and notification support.

## Run it

### Local mode (default)

1. Open `index.html` directly in a modern browser, or serve this folder with any static web server/IDE preview.
2. Create an account. If `config.js` is blank, the app runs in **local mode** and stores data in this browser.

No install or build command is needed.

### PWA and browser notifications

PWA installation and the Notification API require a secure context (`https://` or `http://localhost`). Open the app through a static web server rather than `file://` for those features. The app registers `sw.js` automatically when supported.

## File structure

```text
index.html                 App entry point
styles.css                 All styling, themes and responsive layout
config.js                  Optional Supabase URL and anon key
js/core.js                 Auth, storage, dates, validation, analytics, notifications
js/ui.js                   Icons, modals, toasts, notification center and SVG charts
js/pages-a.js              Auth, Dashboard, Schedule, Tasks, Calendar
js/pages-b.js              Habits, Reminders, Notes, Analytics, Settings
js/app.js                  Shell, hash routing, theme and reminder scheduler
sw.js                      Service worker and notification click handling
manifest.webmanifest       PWA manifest
icons/icon.svg             PWA icon
tests.html / tests.js      Browser test harness
supabase/migrations/       Postgres schema and RLS policy (cloud mode only)
```

## Supabase cloud mode

Leave `config.js` blank for local mode. To enable cloud sync, edit it:

```js
window.MDR_CONFIG = {
  supabaseUrl: 'https://your-project.supabase.co',
  supabaseAnonKey: 'your-public-anon-key',
};
```

Then:

1. Create a Supabase project.
2. Run [`supabase/migrations/0001_initial.sql`](supabase/migrations/0001_initial.sql) in the Supabase SQL Editor. It creates `profiles`, `tasks`, `activities`, `habits`, `habit_completions`, `reminders`, `notifications` and `notes`, with constraints, indexes, triggers, RLS policies and realtime publication.
3. Enable the Email auth provider. Disable email confirmation for local testing, or configure SMTP for production.
4. Add your deployed URL and the auth redirect allow-list URL (`https://your-domain.com/#/auth?mode=reset`) in Supabase Auth settings.
5. Reload the app. The mode badge in the top bar and the auth screen should show **supabase**.

**Never put a service-role key in `config.js` or any other browser file.** Only the public anon key belongs there. Every table is protected by RLS (`auth.uid() = user_id`, or `auth.uid() = id` for profiles), and notification dedupe is enforced by `unique (user_id, dedupe_key)`.

This port uses browser `fetch` against Supabase Auth and REST endpoints. No Supabase SDK or CDN dependency is used.

## Local storage

Local mode uses these keys, all scoped to the signed-in user:

- `mdr_local_users`
- `mdr_local_session`
- `mdr_local_data_<userId>`
- `mdr_local_profile_<userId>`

Passwords are hashed with Web Crypto PBKDF2 (100,000 iterations, SHA-256). Clearing site data removes local accounts and records, so use **Settings → Export JSON** for backups.

## Notifications

- Reminders and overdue tasks are checked immediately, every 20 seconds while the app is open, on focus/visibility changes and after data changes.
- Alerts use stable dedupe keys so the same reminder or overdue task is not inserted twice.
- Browser notifications are best-effort and require permission; without web push, alerts are reliable only while the app or tab is open.
- The notification center stores in-app alerts even when browser notifications are unavailable.

## Tests

Open `tests.html` in a browser. It validates date helpers, validation rules, analytics calculations, local auth/password flows, per-user CRUD and notification dedupe. No test framework or package manager is required.

## Legacy folder

`legacy/` keeps an older backup and is not used by the static app. The active app consists only of the root HTML/CSS/JS files listed above plus `supabase/`.
