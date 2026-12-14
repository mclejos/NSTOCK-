import { useEffect } from 'react';
import { Clock } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useI18n } from '../i18n';

const INACTIVITY_LIMIT_MS = 4.5 * 60 * 1000; // 4m30s -> triggers 30s warning -> 5m total

export function SessionMonitor() {
  const currentUser = useNStockStore((s) => s.currentUser);
  const lastActivityTs = useNStockStore((s) => s.lastActivityTs);
  const sessionWarningSeconds = useNStockStore((s) => s.sessionWarningSeconds);
  const touchActivity = useNStockStore((s) => s.touchActivity);
  const triggerSessionWarning = useNStockStore((s) => s.triggerSessionWarning);
  const dismissSessionWarning = useNStockStore((s) => s.dismissSessionWarning);
  const tickSessionWarning = useNStockStore((s) => s.tickSessionWarning);
  const logout = useNStockStore((s) => s.logout);
  const { t } = useI18n();

  // Track user interactions
  useEffect(() => {
    if (!currentUser) return;
    const handler = () => touchActivity();
    window.addEventListener('pointerdown', handler);
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('pointerdown', handler);
      window.removeEventListener('keydown', handler);
    };
  }, [currentUser, touchActivity]);

  // Check inactivity every 5s
  useEffect(() => {
    if (!currentUser) return;
    const id = window.setInterval(() => {
      if (useNStockStore.getState().sessionWarningSeconds !== null) return;
      if (Date.now() - lastActivityTs >= INACTIVITY_LIMIT_MS) {
        triggerSessionWarning();
      }
    }, 5000);
    return () => window.clearInterval(id);
  }, [currentUser, lastActivityTs, triggerSessionWarning]);

  // Countdown while warning is open
  useEffect(() => {
    if (sessionWarningSeconds === null) return;
    const id = window.setInterval(() => {
      tickSessionWarning();
    }, 1000);
    return () => window.clearInterval(id);
  }, [sessionWarningSeconds, tickSessionWarning]);

  if (!currentUser || sessionWarningSeconds === null) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-[380px] rounded-2xl bg-white p-5 shadow-elevated border border-bakery-border text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-golden">
          <Clock className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-lg font-bold text-bakery-text">{t('session.warningTitle')}</h3>
        <p className="mt-1.5 text-sm text-bakery-muted">
          {t('session.warningBody', { seconds: sessionWarningSeconds })}
        </p>
        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={() => logout('manual')}
            className="btn-secondary flex-1 text-sm"
          >
            {t('session.signOutNow')}
          </button>
          <button
            type="button"
            onClick={dismissSessionWarning}
            className="btn-primary flex-1 text-sm"
          >
            {t('session.staySignedIn')}
          </button>
        </div>
      </div>
    </div>
  );
}
