import { useState, type FormEvent } from 'react';
import { CalendarDays, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { email as validateEmail, password as validatePassword, required, hasErrors } from '../lib/validation';
import { store } from '../lib/store';
import { Field, ErrorBanner } from '../components/ui';

type Mode = 'login' | 'signup' | 'forgot' | 'reset';

export function AuthPage() {
  const { signIn, signUp, sendPasswordReset, mode } = useAuth();
  const [view, setView] = useState<Mode>(() => (window.location.hash.includes('type=recovery') ? 'reset' : 'login'));
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '', localNewPassword: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const set = (key: keyof typeof values, value: string) => setValues((v) => ({ ...v, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage('');
    const next: Record<string, string> = {};
    if (view === 'signup') {
      next.name = required(values.name, 'Name') || (values.name.trim().length > 60 ? 'Name is too long.' : '');
      next.confirm = values.password === values.confirm ? '' : 'Passwords do not match.';
    }
    if (view !== 'reset') next.email = validateEmail(values.email);
    if (view === 'login' || view === 'signup' || view === 'reset') next.password = validatePassword(values.password);
    if (view === 'forgot' && mode === 'local') next.localNewPassword = validatePassword(values.localNewPassword);
    if (view === 'reset') next.confirm = values.password === values.confirm ? '' : 'Passwords do not match.';
    setErrors(next);
    if (hasErrors(next)) return;

    setBusy(true);
    try {
      if (view === 'login') await signIn(values.email, values.password);
      else if (view === 'signup') {
        await signUp(values.email, values.password, values.name);
        setMessage('Account created. Check your inbox if email confirmation is enabled.');
      } else if (view === 'forgot') {
        await sendPasswordReset(values.email, mode === 'local' ? values.localNewPassword : undefined);
        setMessage(mode === 'local' ? 'Password updated. You can sign in now.' : 'Password reset link sent. Check your email.');
        setView('login');
      } else {
        await store.updatePassword(values.password);
        setMessage('Password updated successfully.');
        window.location.hash = '/dashboard';
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const titles: Record<Mode, string> = { login: 'Welcome back', signup: 'Create your account', forgot: 'Reset your password', reset: 'Choose a new password' };
  const subtitles: Record<Mode, string> = {
    login: 'Sign in to plan a focused, productive day.',
    signup: 'Start organizing your schedule, tasks and habits.',
    forgot: "We'll help you get back into your account.",
    reset: 'Use at least 8 characters for your new password.',
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-navy-800 via-navy-700 to-purple-800 p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-purple-400/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur"><CalendarDays className="h-6 w-6" /></div>
          <div><p className="text-lg font-extrabold">My Daily Routine</p><p className="text-xs uppercase tracking-[.2em] text-white/60">Plan · Focus · Grow</p></div>
        </div>
        <div className="relative max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">Your whole day, finally in one place.</h2>
          <p className="mt-4 text-white/75">Schedule your time, crush your tasks, build habits that stick and see your progress grow — every single day.</p>
          <div className="mt-10 grid grid-cols-3 gap-3 text-sm">
            {[['9', 'sections'], ['100%', 'private'], ['24/7', 'accessible']].map(([value, label]) => (
              <div key={label} className="rounded-2xl bg-white/10 p-4 backdrop-blur"><p className="text-xl font-bold">{value}</p><p className="text-xs text-white/65">{label}</p></div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-white/50">© {new Date().getFullYear()} My Daily Routine</p>
      </div>

      <div className="flex items-center justify-center bg-[var(--app-bg)] p-5 sm:p-10">
        <div className="w-full max-w-md animate-fade-in">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-700 text-white"><CalendarDays className="h-5 w-5" /></div><p className="font-extrabold">My Daily Routine</p></div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)]">{titles[view]}</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">{subtitles[view]}</p>

          {mode === 'local' && (
            <div className="mt-5 rounded-xl border border-navy-200 bg-navy-50 p-3 text-xs leading-relaxed text-navy-800 dark:border-navy-800 dark:bg-navy-950/40 dark:text-navy-200">
              <strong>Local mode:</strong> Supabase env vars aren't set, so accounts and data are stored securely in this browser. Add credentials to enable cloud sync across devices.
            </div>
          )}
          {message && <div className="mt-5"><ErrorBanner message={message} /></div>}

          <form className="mt-7 space-y-4" onSubmit={(e) => void submit(e)} noValidate>
            {view === 'signup' && (
              <Field label="Full name" required error={errors.name}>
                <div className="relative"><UserRound className="absolute left-3 top-3 h-4 w-4 text-ink-400" /><input className="input pl-9" value={values.name} onChange={(e) => set('name', e.target.value)} placeholder="Ada Lovelace" autoComplete="name" /></div>
              </Field>
            )}
            {view !== 'reset' && (
              <Field label="Email address" required error={errors.email}>
                <div className="relative"><Mail className="absolute left-3 top-3 h-4 w-4 text-ink-400" /><input className="input pl-9" type="email" value={values.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" autoComplete="email" /></div>
              </Field>
            )}
            {(view === 'login' || view === 'signup' || view === 'reset') && (
              <Field label={view === 'reset' ? 'New password' : 'Password'} required error={errors.password} hint={view === 'signup' ? 'At least 8 characters.' : undefined}>
                <div className="relative"><LockKeyhole className="absolute left-3 top-3 h-4 w-4 text-ink-400" /><input className="input px-9" type={showPassword ? 'text' : 'password'} value={values.password} onChange={(e) => set('password', e.target.value)} placeholder="••••••••" autoComplete={view === 'login' ? 'current-password' : 'new-password'} /><button type="button" className="absolute right-2 top-2 rounded-lg p-1.5 text-ink-400 hover:text-[var(--text)]" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
              </Field>
            )}
            {(view === 'signup' || view === 'reset') && (
              <Field label="Confirm password" required error={errors.confirm}>
                <div className="relative"><LockKeyhole className="absolute left-3 top-3 h-4 w-4 text-ink-400" /><input className="input pl-9" type="password" value={values.confirm} onChange={(e) => set('confirm', e.target.value)} placeholder="••••••••" autoComplete="new-password" /></div>
              </Field>
            )}
            {view === 'forgot' && mode === 'local' && (
              <Field label="New password" required error={errors.localNewPassword} hint="Local accounts are reset directly in this browser.">
                <input className="input" type="password" value={values.localNewPassword} onChange={(e) => set('localNewPassword', e.target.value)} placeholder="At least 8 characters" />
              </Field>
            )}
            <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Please wait…' : view === 'login' ? 'Sign in' : view === 'signup' ? 'Create account' : view === 'forgot' ? 'Reset password' : 'Update password'}</button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm">
            {view === 'login' ? (
              <>
                <button className="font-semibold text-navy-600 hover:underline dark:text-navy-300" onClick={() => { setView('forgot'); setMessage(''); }}>Forgot password?</button>
                <button className="font-semibold text-navy-600 hover:underline dark:text-navy-300" onClick={() => { setView('signup'); setMessage(''); }}>Create an account →</button>
              </>
            ) : (
              <button className="inline-flex items-center gap-1 font-semibold text-navy-600 hover:underline dark:text-navy-300" onClick={() => { setView('login'); setMessage(''); }}>← Back to sign in</button>
            )}
          </div>
          {view === 'signup' && <p className="mt-4 flex items-start gap-2 text-xs text-[var(--muted)]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> Your data is protected by row-level security in Supabase when configured.</p>}
        </div>
      </div>
    </div>
  );
}
