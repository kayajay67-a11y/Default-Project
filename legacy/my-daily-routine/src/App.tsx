import { useEffect, useState, type ReactNode } from 'react';
import { CalendarDays } from 'lucide-react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { DataProvider } from './hooks/useData';
import { ThemeProvider } from './hooks/useTheme';
import { ToastProvider } from './hooks/useToast';
import { useReminderScheduler } from './hooks/useReminderScheduler';
import { Layout } from './components/Layout';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { Schedule } from './pages/Schedule';
import { Tasks } from './pages/Tasks';
import { CalendarPage } from './pages/Calendar';
import { Habits } from './pages/Habits';
import { Reminders } from './pages/Reminders';
import { Notes } from './pages/Notes';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';
import { currentSection, navigate } from './lib/navigation';
import type { SectionId } from './lib/navigation';

function LoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--app-bg)]">
      <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-navy-700 text-white shadow-card"><CalendarDays className="h-7 w-7" /></div>
      <p className="text-sm font-bold text-[var(--muted)]">Loading My Daily Routine…</p>
    </div>
  );
}

function AppContent() {
  const { user, loading } = useAuth();
  const [section, setSection] = useState<SectionId>(currentSection());
  useReminderScheduler();

  useEffect(() => {
    const onHash = () => setSection(currentSection());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (user && !window.location.hash) navigate('dashboard');
  }, [user]);

  if (loading) return <LoadingScreen />;
  if (!user) return <AuthPage />;

  const pages: Record<SectionId, ReactNode> = {
    dashboard: <Dashboard />,
    schedule: <Schedule />,
    tasks: <Tasks />,
    calendar: <CalendarPage />,
    habits: <Habits />,
    reminders: <Reminders />,
    notes: <Notes />,
    analytics: <Analytics />,
    settings: <Settings />,
  };

  return <Layout>{pages[section]}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <ToastProvider>
          <DataProvider>
            <AppContent />
          </DataProvider>
        </ToastProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
