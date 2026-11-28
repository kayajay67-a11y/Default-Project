import { useEffect, useMemo, useState } from 'react';
import { Link } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity as ActivityIcon, CheckCircle2, Clock3, Flame, ListTodo, Plus, Sparkles, TrendingUp } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { activityStats, dailyProductivity, habitCompletionRate, habitStreak, taskStats } from '../lib/analytics';
import { CATEGORY_COLORS } from '../types';
import { durationLabel, formatClock, formatLongDate, formatTime, localDate } from '../lib/date';
import { navigate } from '../lib/navigation';
import { Badge, EmptyState, PageHeader, ProgressBar, StatCard } from '../components/ui';

export function Dashboard() {
  const { profile } = useAuth();
  const { data } = useData();
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const today = localDate(now);
  const fmt = profile?.time_format ?? '24h';
  const stats = useMemo(() => taskStats(data.tasks, today), [data.tasks, today]);
  const acts = useMemo(() => activityStats(data.activities, today), [data.activities, today]);
  const habits = useMemo(() => habitCompletionRate(data.habits, data.habit_completions, 7, today), [data.habits, data.habit_completions, today]);
  const chart = useMemo(() => dailyProductivity(data.tasks, 14, today), [data.tasks, today]);
  const todaySchedule = useMemo(
    () => data.activities.filter((a) => a.date === today).sort((a, b) => a.start_time.localeCompare(b.start_time)),
    [data.activities, today],
  );
  const bestStreak = useMemo(
    () => Math.max(0, ...data.habits.filter((h) => !h.archived).map((h) => habitStreak(h.id, data.habit_completions, today))),
    [data.habits, data.habit_completions, today],
  );
  const firstName = profile?.full_name?.split(' ')[0] || 'there';
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="animate-fade-in">
      <div className="card-pad relative mb-6 overflow-hidden bg-gradient-to-br from-navy-700 via-navy-800 to-purple-800 !text-white">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-white/65"><Sparkles className="h-3.5 w-3.5" /> {formatLongDate(now)}</p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{greeting}, {firstName}!</h1>
            <p className="mt-1.5 text-sm text-white/75">Here's what your day looks like. Stay focused — you've got this.</p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-4xl font-extrabold tabular-nums tracking-tight sm:text-5xl">{formatClock(now, fmt)}</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-white/60">Your local time</p>
          </div>
        </div>
        <div className="relative mt-6 flex flex-wrap gap-2">
          <button className="rounded-xl bg-white px-4 py-2 text-sm font-bold text-navy-800 transition hover:bg-white/90" onClick={() => navigate('tasks')}><Plus className="mr-1.5 inline h-4 w-4" />New task</button>
          <button className="rounded-xl bg-white/15 px-4 py-2 text-sm font-bold text-white backdrop-blur transition hover:bg-white/25" onClick={() => navigate('schedule')}><Plus className="mr-1.5 inline h-4 w-4" />New activity</button>
        </div>
      </div>

      <PageHeader title="Overview" subtitle="Real-time insights from your tasks, schedule and habits." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total tasks" value={stats.total} sub={`${stats.dueToday} due today`} icon={<ListTodo className="h-5 w-5" />} />
        <StatCard label="Completed" value={stats.completed} sub={`${stats.overall}% of all tasks`} icon={<CheckCircle2 className="h-5 w-5" />} color="#10b981" />
        <StatCard label="Pending" value={stats.pending} sub={`${stats.overdue} overdue`} icon={<Clock3 className="h-5 w-5" />} color="#f59e0b" />
        <StatCard label="Day streak" value={bestStreak} sub={`${habits.active} active habits`} icon={<Flame className="h-5 w-5" />} color="#ec4899" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <div className="card-pad xl:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div><h2 className="section-title">Weekly progress</h2><p className="muted mt-0.5">Task completion over the last 14 days</p></div>
            <button className="text-xs font-bold text-navy-600 hover:underline dark:text-navy-300" onClick={() => navigate('analytics')}>View analytics <Link className="inline h-3.5 w-3.5" /></button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <defs><linearGradient id="productivity" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} /><stop offset="100%" stopColor="#6366f1" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted)" />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted)" tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid var(--border)', background: 'var(--card-bg)', color: 'var(--text)', fontSize: 12 }} formatter={(value) => [`${value}%`, 'Completed']} />
                <Area type="monotone" dataKey="percentage" stroke="#4f46e5" strokeWidth={2.5} fill="url(#productivity)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card-pad">
            <h2 className="section-title">Today's productivity</h2>
            <p className="muted mt-0.5">Tasks due today</p>
            <div className="mt-5 flex items-end gap-2"><p className="text-4xl font-extrabold text-navy-700 dark:text-navy-300">{stats.productivity}%</p><p className="mb-1 text-xs text-[var(--muted)]">{stats.doneToday} of {stats.dueToday} done</p></div>
            <ProgressBar value={stats.productivity} className="mt-4" />
          </div>
          <div className="card-pad">
            <h2 className="section-title">Habit completion</h2>
            <p className="muted mt-0.5">Last 7 days across {habits.active} habits</p>
            <div className="mt-5 flex items-end gap-2"><p className="text-4xl font-extrabold text-purple-600 dark:text-purple-400">{habits.percentage}%</p><p className="mb-1 text-xs text-[var(--muted)]">{habits.done}/{habits.possible} check-ins</p></div>
            <ProgressBar value={habits.percentage} color="#8b5cf6" className="mt-4" />
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <div className="card-pad">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="section-title">Today's schedule</h2><p className="muted mt-0.5">{acts.today} activities planned</p></div><button className="text-xs font-bold text-navy-600 hover:underline dark:text-navy-300" onClick={() => navigate('schedule')}>Open schedule</button></div>
          {todaySchedule.length === 0 ? (
            <EmptyState title="No activities today" description="Add an activity to structure your day." icon={<Clock3 className="h-6 w-6" />} action={<button className="btn-secondary" onClick={() => navigate('schedule')}>Add activity</button>} />
          ) : (
            <div className="scrollbar-thin max-h-80 space-y-2 overflow-y-auto pr-1">
              {todaySchedule.slice(0, 6).map((activity) => (
                <div key={activity.id} className="flex items-center gap-3 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                  <div className="h-9 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: activity.color }} />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-semibold ${activity.completed ? 'text-[var(--muted)] line-through' : 'text-[var(--text)]'}`}>{activity.title}</p>
                    <p className="text-xs text-[var(--muted)]">{formatTime(activity.start_time, fmt)} – {formatTime(activity.end_time, fmt)} · {durationLabel(activity.start_time, activity.end_time)}</p>
                  </div>
                  <Badge color={activity.color}>{activity.category}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-pad">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="section-title">Upcoming activities</h2><p className="muted mt-0.5">What's coming next</p></div><button className="text-xs font-bold text-navy-600 hover:underline dark:text-navy-300" onClick={() => navigate('calendar')}>Open calendar</button></div>
          {acts.upcoming.length === 0 ? (
            <EmptyState title="Nothing upcoming" description="Scheduled activities will show up here." icon={<ActivityIcon className="h-6 w-6" />} />
          ) : (
            <div className="scrollbar-thin max-h-80 space-y-2 overflow-y-auto pr-1">
              {acts.upcoming.slice(0, 6).map((activity) => (
                <div key={activity.id} className="flex items-center gap-3 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-navy-50 text-navy-700 dark:bg-navy-900/50 dark:text-navy-200">
                    <span className="text-sm font-extrabold leading-none">{new Date(`${activity.date}T00:00:00`).getDate()}</span>
                    <span className="text-[9px] font-bold uppercase">{new Date(`${activity.date}T00:00:00`).toLocaleDateString(undefined, { month: 'short' })}</span>
                  </div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-[var(--text)]">{activity.title}</p><p className="text-xs text-[var(--muted)]">{formatTime(activity.start_time, fmt)} · {activity.category}</p></div>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: activity.color }} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card-pad mt-5">
        <div className="mb-4 flex items-center justify-between"><div><h2 className="section-title">Priority tasks</h2><p className="muted mt-0.5">High priority items still open</p></div><button className="text-xs font-bold text-navy-600 hover:underline dark:text-navy-300" onClick={() => navigate('tasks')}>All tasks</button></div>
        {data.tasks.filter((t) => !t.completed && t.priority === 'high').length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-[var(--muted)]"><TrendingUp className="h-4 w-4 text-emerald-500" /> No high-priority tasks pending. Nice work!</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {data.tasks.filter((t) => !t.completed && t.priority === 'high').slice(0, 6).map((task) => (
              <div key={task.id} className="flex items-center gap-3 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                <p className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--text)]">{task.title}</p>
                <Badge color={CATEGORY_COLORS[task.category]}>{task.category}</Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
