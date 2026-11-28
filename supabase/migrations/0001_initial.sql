-- My Daily Routine — initial database schema
-- Run in Supabase SQL Editor or with `supabase db push`.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  avatar_url text,
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  time_format text not null default '24h' check (time_format in ('12h', '24h')),
  week_start text not null default 'monday' check (week_start in ('monday', 'sunday')),
  notifications_enabled boolean not null default true,
  browser_notifications boolean not null default true,
  due_alerts_enabled boolean not null default true,
  reminder_lead_minutes integer not null default 10 check (reminder_lead_minutes between 0 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  due_date date,
  due_time time,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  category text not null default 'Personal' check (category in ('Personal','Work','Study','Exercise','Health','Family','Travel','Other')),
  tags text[] not null default '{}',
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  date date not null,
  start_time time not null,
  end_time time not null,
  category text not null default 'Personal' check (category in ('Personal','Work','Study','Exercise','Health','Family','Travel','Other')),
  color text not null default '#6366f1',
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activities_time_order check (end_time > start_time)
);

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  color text not null default '#6366f1',
  icon text not null default '🎯',
  weekly_target integer not null default 7 check (weekly_target between 1 and 7),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.habit_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  date date not null,
  created_at timestamptz not null default now(),
  unique (habit_id, date)
);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  message text not null default '',
  remind_at timestamptz not null,
  category text not null default 'Personal' check (category in ('Personal','Work','Study','Exercise','Health','Family','Travel','Other')),
  reference_type text not null default 'custom' check (reference_type in ('task','activity','custom')),
  reference_id uuid,
  enabled boolean not null default true,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null default '',
  type text not null default 'system' check (type in ('reminder','overdue','system')),
  reference_id uuid,
  dedupe_key text,
  read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  content text not null default '',
  category text not null default 'Personal' check (category in ('Personal','Work','Study','Exercise','Health','Family','Travel','Other')),
  pinned boolean not null default false,
  color text not null default '#6366f1',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Updated-at triggers
-- ---------------------------------------------------------------------------
drop trigger if exists trg_tasks_updated on public.tasks;
create trigger trg_tasks_updated before update on public.tasks for each row execute function public.set_updated_at();
drop trigger if exists trg_activities_updated on public.activities;
create trigger trg_activities_updated before update on public.activities for each row execute function public.set_updated_at();
drop trigger if exists trg_habits_updated on public.habits;
create trigger trg_habits_updated before update on public.habits for each row execute function public.set_updated_at();
drop trigger if exists trg_reminders_updated on public.reminders;
create trigger trg_reminders_updated before update on public.reminders for each row execute function public.set_updated_at();
drop trigger if exists trg_notifications_updated on public.notifications;
create trigger trg_notifications_updated before update on public.notifications for each row execute function public.set_updated_at();
drop trigger if exists trg_notes_updated on public.notes;
create trigger trg_notes_updated before update on public.notes for each row execute function public.set_updated_at();
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists idx_tasks_user_due on public.tasks(user_id, due_date desc);
create index if not exists idx_tasks_user_completed on public.tasks(user_id, completed);
create index if not exists idx_tasks_user_category on public.tasks(user_id, category);
create index if not exists idx_activities_user_date on public.activities(user_id, date, start_time);
create index if not exists idx_habits_user on public.habits(user_id);
create index if not exists idx_habit_completions_user_date on public.habit_completions(user_id, date desc);
create index if not exists idx_habit_completions_habit on public.habit_completions(habit_id, date desc);
create index if not exists idx_reminders_user_at on public.reminders(user_id, remind_at);
create index if not exists idx_notifications_user_created on public.notifications(user_id, created_at desc);
create index if not exists idx_notes_user_updated on public.notes(user_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- Auto-create a profile for each new auth user
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.activities enable row level security;
alter table public.habits enable row level security;
alter table public.habit_completions enable row level security;
alter table public.reminders enable row level security;
alter table public.notifications enable row level security;
alter table public.notes enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

do $$
declare
  t text;
begin
  foreach t in array array['tasks','activities','habits','habit_completions','reminders','notifications','notes'] loop
    execute format('drop policy if exists %I on public.%I', 'own_select_' || t, t);
    execute format('create policy %I on public.%I for select using (auth.uid() = user_id)', 'own_select_' || t, t);
    execute format('drop policy if exists %I on public.%I', 'own_insert_' || t, t);
    execute format('create policy %I on public.%I for insert with check (auth.uid() = user_id)', 'own_insert_' || t, t);
    execute format('drop policy if exists %I on public.%I', 'own_update_' || t, t);
    execute format('create policy %I on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', 'own_update_' || t, t);
    execute format('drop policy if exists %I on public.%I', 'own_delete_' || t, t);
    execute format('create policy %I on public.%I for delete using (auth.uid() = user_id)', 'own_delete_' || t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Realtime (used by the client to refresh after changes from other tabs)
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['profiles','tasks','activities','habits','habit_completions','reminders','notifications','notes'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
