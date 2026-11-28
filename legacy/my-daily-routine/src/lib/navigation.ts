import { BarChart3, CalendarDays, CheckSquare2, ClipboardList, Clock3, LayoutDashboard, NotebookPen, Settings, BellRing } from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'schedule', label: 'My Schedule', icon: Clock3 },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare2 },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'habits', label: 'Habits', icon: ClipboardList },
  { id: 'reminders', label: 'Reminders', icon: BellRing },
  { id: 'notes', label: 'Notes', icon: NotebookPen },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

export type SectionId = (typeof NAV_ITEMS)[number]['id'];
export const isSection = (value: string): value is SectionId => NAV_ITEMS.some((item) => item.id === value);

export function currentSection(): SectionId {
  const hash = window.location.hash.replace(/^#\/?/, '').split('/')[0];
  return isSection(hash) ? hash : 'dashboard';
}

export function navigate(section: SectionId): void {
  window.location.hash = `/${section}`;
}
