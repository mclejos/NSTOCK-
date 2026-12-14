import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useForecastData } from '../hooks/useForecastData';
import { useI18n } from '../i18n';
import { StatusBadge } from './StatusBadge';

export function NotificationsDrawer() {
  const open = useNStockStore((s) => s.notificationsOpen);
  const setOpen = useNStockStore((s) => s.setNotificationsOpen);
  const markAlertRead = useNStockStore((s) => s.markAlertRead);
  const markAllAlertsRead = useNStockStore((s) => s.markAllAlertsRead);
  const { alerts } = useForecastData();
  const { t } = useI18n();
  const navigate = useNavigate();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center bg-black/45 p-3"
      role="dialog"
      aria-modal="true"
    >
      <div className="mt-10 flex max-h-[75vh] w-full max-w-[400px] flex-col rounded-2xl bg-white shadow-elevated border border-bakery-border overflow-hidden">
        <div className="flex items-center justify-between border-b border-bakery-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-golden" />
            <h3 className="text-base font-bold text-bakery-text">{t('notifications.title')}</h3>
          </div>
          <div className="flex items-center gap-1">
            {alerts.some((a) => !a.read) && (
              <button
                type="button"
                onClick={() => markAllAlertsRead(alerts.map((a) => a.id))}
                className="flex min-h-[36px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-golden hover:bg-cream"
              >
                <CheckCheck className="h-4 w-4" />
                <span>{t('alerts.markAllRead')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-9 w-9 min-h-[36px] items-center justify-center rounded-full text-bakery-muted hover:bg-cream"
              aria-label={t('app.close')}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {alerts.length === 0 ? (
            <p className="py-8 text-center text-sm text-bakery-muted">{t('notifications.empty')}</p>
          ) : (
            alerts.map((a) => (
              <div
                key={a.id}
                onClick={() => {
                  markAlertRead(a.id);
                  setOpen(false);
                  navigate('/alerts');
                }}
                className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                  a.read ? 'border-bakery-border/60 bg-white' : 'border-golden/40 bg-cream/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge
                    status={a.type === 'low_now' ? 'low' : a.type === 'projected_low' ? 'projected_low' : 'high'}
                    compact
                  />
                  {!a.read && <span className="h-2 w-2 rounded-full bg-status-low" />}
                </div>
                <p className="mt-1.5 text-sm text-bakery-text">
                  {t(a.messageKey, a.messageParams)}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
