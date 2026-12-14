import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';

export function ToastContainer() {
  const toasts = useNStockStore((s) => s.toasts);
  const removeToast = useNStockStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed left-1/2 top-14 z-[60] flex w-full max-w-[400px] -translate-x-1/2 flex-col gap-2 px-3"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styles = {
          success: { bg: 'bg-green-700 text-white', Icon: CheckCircle2 },
          error: { bg: 'bg-red-700 text-white', Icon: AlertCircle },
          warning: { bg: 'bg-amber-700 text-white', Icon: AlertTriangle },
          info: { bg: 'bg-bakery-text text-cream', Icon: Info },
        }[toast.type];
        const Icon = styles.Icon;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium shadow-elevated ${styles.bg}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Close"
              className="flex h-7 w-7 min-h-[28px] shrink-0 items-center justify-center rounded-lg hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
