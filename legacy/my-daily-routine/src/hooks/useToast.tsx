import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  message: string;
  type: ToastType;
}
interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
let toastId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setToasts((items) => items.filter((t) => t.id !== id)), []);
  const toast = useCallback(
    (message: string, type: ToastType = 'success') => {
      const id = ++toastId;
      setToasts((items) => [...items, { id, message, type }]);
      window.setTimeout(() => dismiss(id), 4200);
    },
    [dismiss],
  );
  const value = useMemo(() => ({ toast }), [toast]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-20 right-4 z-[100] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2 sm:bottom-6" aria-live="polite">
        {toasts.map((item) => {
          const Icon = item.type === 'success' ? CheckCircle2 : item.type === 'error' ? AlertCircle : Info;
          return (
            <div key={item.id} className="pointer-events-auto flex animate-slide-in items-start gap-3 rounded-xl border border-ink-200 bg-[var(--card-bg)] p-3.5 shadow-card dark:border-ink-700">
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${item.type === 'success' ? 'text-emerald-500' : item.type === 'error' ? 'text-rose-500' : 'text-navy-500'}`} />
              <p className="flex-1 text-sm font-medium text-[var(--text)]">{item.message}</p>
              <button className="rounded-md p-1 text-[var(--muted)] hover:bg-ink-100 dark:hover:bg-ink-800" onClick={() => dismiss(item.id)} aria-label="Dismiss notification">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider.');
  return ctx;
}
