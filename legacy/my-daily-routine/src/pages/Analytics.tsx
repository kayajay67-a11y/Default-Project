import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, RadialBar, RadialBarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, BarChart3, CheckCircle2, Clock3, Target } from 'lucide-react';
import { useData } from '../hooks/useData';
import { categoryDistribution, dailyProductivity, habitCompletionRate, habitMonthly, habitStreak, monthlyProductivity, taskStats, weeklyCompletion } from '../lib/analytics';
import { localDate } from '../lib/date';
import { CATEGORY_COLORS } from '../types';
import { EmptyState, PageHeader, StatCard } from '../components/ui';

const tooltipStyle = { borderRadius: 12, border: '1px solid var(--border)', background: 'var(--card-bg)', color: 'var(--text)', fontSize: 12 };

export function Analytics() {
  const { data } = useData();
  const [monthOffset, setMonthOffset] = useState(0);
  const [habitId, setHabitId] = useState<string>('');
  const now = new Date();
  const monthDate = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);
  const today = localDate();
  const stats = useMemo(() => taskStats(data.tasks, today), [data.tasks, today]);
  const daily = useMemo(() => dailyProductivity(data.tasks, 14, today), [data.tasks, today]);
  const weekly = useMemo(() => weeklyCompletion(data.tasks, 8, today), [data.tasks, today]);
  const monthly = useMemo(() => monthlyProductivity(data.tasks, monthDate.getFullYear(), monthDate.getMonth()), [data.tasks, monthDate.getFullYear(), monthDate.getMonth()]);
  const categories = useMemo(() => categoryDistribution(data.tasks), [data.tasks]);
  const habitRate = useMemo(() => habitCompletionRate(data.habits, data.habit_completions, 30, today), [data.habits, data.habit_completions, today]);
  const selectedHabit = data.habits.find((h) => h.id === habitId) ?? data.habits[0];
  const habitGrid = useMemo(() => (selectedHabit ? habitMonthly(selectedHabit.id, data.habit_completions, monthDate.getFullYear(), monthDate.getMonth()) : []), [selectedHabit, data.habit_completions, monthDate]);
  const status = [
    { name: 'Completed', value: stats.completed, color: '#10b981' },
    { name: 'Pending', value: stats.pending, color: '#6366f1' },
  ];

  if (data.tasks.length === 0 && data.habits.length === 0) {
    return (
      <div className="animate-fade-in">
        <PageHeader title="Analytics" subtitle="Insights calculated from your real data." />
        <EmptyState title="No data to analyse yet" description="Create tasks, schedule activities and track habits — your charts will appear here automatically." icon={<BarChart3 className="h-6 w-6" />} />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Analytics" subtitle={`Insights from ${data.tasks.length} tasks, ${data.activities.length} activities and ${data.habits.length} habits.`} actions={<div className="flex items-center gap-2"><button className="btn-secondary !p-2" onClick={() => setMonthOffset((v) => v + 1)} aria-label="Previous month">‹</button><span className="min-w-32 text-center text-sm font-bold">{monthDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span><button className="btn-secondary !p-2" onClick={() => setMonthOffset((v) => Math.max(0, v - 1))} aria-label="Next month" disabled={monthOffset === 0}>›</button></div>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Completion rate" value={`${stats.overall}%`} sub={`${stats.completed} of ${stats.total} tasks`} icon={<CheckCircle2 className="h-5 w-5" />} />
        <StatCard label="Tasks pending" value={stats.pending} sub={`${stats.overdue} overdue`} icon={<Clock3 className="h-5 w-5" />} color="#f59e0b" />
        <StatCard label="Activities" value={data.activities.length} sub={`${data.activities.filter((a) => a.completed).length} completed`} icon={<Activity className="h-5 w-5" />} color="#0ea5e9" />
        <StatCard label="Habit consistency" value={`${habitRate.percentage}%`} sub={`${habitRate.done}/${habitRate.possible} last 30 days`} icon={<Target className="h-5 w-5" />} color="#8b5cf6" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <div className="card-pad">
          <h2 className="section-title">Daily productivity</h2><p className="muted mt-0.5">Completion percentage by day (14 days)</p>
          <div className="mt-5 h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={daily} margin={{ left: -22, right: 8 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted)" /><YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted)" tickFormatter={(v) => `${v}%`} /><Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}%`, 'Completed']} /><Bar dataKey="percentage" fill="#4f46e5" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </div>
        <div className="card-pad">
          <h2 className="section-title">Weekly task completion</h2><p className="muted mt-0.5">Completed vs pending per week</p>
          <div className="mt-5 h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={weekly} margin={{ left: -22, right: 8 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted)" /><YAxis tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted)" allowDecimals={false} /><Tooltip contentStyle={tooltipStyle} /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} /><Bar dataKey="completed" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} /><Bar dataKey="pending" stackId="a" fill="#cbd5e1" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </div>
        <div className="card-pad">
          <h2 className="section-title">Monthly productivity</h2><p className="muted mt-0.5">{monthDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
          <div className="mt-5 h-64"><ResponsiveContainer width="100%" height="100%"><LineChart data={monthly} margin={{ left: -22, right: 8 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted)" interval={4} /><YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted)" tickFormatter={(v) => `${v}%`} /><Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}%`, 'Completed']} /><Line type="monotone" dataKey="percentage" stroke="#8b5cf6" strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer></div>
        </div>
        <div className="card-pad">
          <h2 className="section-title">Completed vs pending</h2><p className="muted mt-0.5">All tasks in your account</p>
          <div className="mt-5 h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={status} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={4}>{status.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip contentStyle={tooltipStyle} /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} /></PieChart></ResponsiveContainer></div>
        </div>
        <div className="card-pad">
          <h2 className="section-title">Category distribution</h2><p className="muted mt-0.5">Where your tasks are concentrated</p>
          <div className="mt-5 h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categories} dataKey="value" nameKey="name" outerRadius={90}>{categories.map((entry) => <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name as keyof typeof CATEGORY_COLORS] ?? '#64748b'} />)}</Pie><Tooltip contentStyle={tooltipStyle} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} /></PieChart></ResponsiveContainer></div>
        </div>
        <div className="card-pad">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="section-title">Habit completion</h2><p className="muted mt-0.5">Consistency over the last 30 days</p></div>{data.habits.length > 0 && <select className="input !w-auto !py-1.5 !text-xs" value={selectedHabit?.id ?? ''} onChange={(e) => setHabitId(e.target.value)} aria-label="Select habit">{data.habits.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select>}</div>
          <div className="mt-4 grid gap-4 sm:grid-cols-[180px_1fr]">
            <div className="h-48"><ResponsiveContainer width="100%" height="100%"><RadialBarChart innerRadius="55%" outerRadius="90%" data={[{ name: 'Completion', value: habitRate.percentage, fill: '#8b5cf6' }]} startAngle={90} endAngle={-270}><RadialBar dataKey="value" cornerRadius={12} /><Tooltip contentStyle={tooltipStyle} /></RadialBarChart></ResponsiveContainer><p className="-mt-8 text-center text-sm font-bold">{habitRate.percentage}%</p></div>
            <div>
              {selectedHabit ? (
                <>
                  <p className="text-sm font-bold">{selectedHabit.name} · {habitGrid.filter((c) => c.done).length} days this month</p>
                  <p className="muted mt-1">Current streak: {habitStreak(selectedHabit.id, data.habit_completions, today)} days</p>
                  <div className="mt-3 grid grid-cols-7 gap-1">{habitGrid.map((c) => <span key={c.date} title={c.date} className={`flex aspect-square items-center justify-center rounded-md text-[10px] font-semibold ${c.done ? 'text-white' : 'bg-ink-100 text-[var(--muted)] dark:bg-ink-800'}`} style={{ backgroundColor: c.done ? selectedHabit.color : undefined }}>{c.day}</span>)}</div>
                </>
              ) : <p className="muted">Create a habit to see its statistics.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
