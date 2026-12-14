import { useState } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useForecastData } from '../hooks/useForecastData';
import { useI18n } from '../i18n';
import { AlertType } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';

export function AlertsPage() {
  const markAlertRead = useNStockStore((s) => s.markAlertRead);
  const markAllAlertsRead = useNStockStore((s) => s.markAllAlertsRead);
  const { alerts } = useForecastData();
  const { t } = useI18n();
  const [filter, setFilter] = useState<'all' | AlertType>('all');

  const filtered = filter === 'all' ? alerts : alerts.filter((a) => a.type === filter);
  const hasUnread = alerts.some((a) => !a.read);

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-bakery-text">{t('alerts.title')}</h1>
        {hasUnread && (
          <button
            type="button"
            onClick={() => markAllAlertsRead(alerts.map((a) => a.id))}
            className="flex min-h-[38px] items-center gap-1 rounded-xl border border-bakery-border bg-white px-3 text-xs font-bold text-golden hover:bg-cream"
          >
            <CheckCheck className="h-4 w-4" />
            <span>{t('alerts.markAllRead')}</span>
          </button>
        )}
      </div>

      {/* Filter chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {(['all', 'low_now', 'projected_low', 'excess'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === key
                ? 'border-golden bg-golden text-white'
                : 'border-bakery-border bg-white text-bakery-text hover:bg-cream-dark'
            }`}
          >
            {t(`alerts.filters.${key}`)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title={t('alerts.emptyTitle')}
          body={t('alerts.emptyBody')}
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((a) => (
            <div
              key={a.id}
              className={`bakery-card space-y-2 transition-colors ${
                a.read ? 'opacity-80' : 'border-l-4 border-l-golden bg-[#FFFDF7]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <StatusBadge
                  status={
                    a.type === 'low_now'
                      ? 'low'
                      : a.type === 'projected_low'
                        ? 'projected_low'
                        : 'high'
                  }
                />
                {!a.read && (
                  <button
                    type="button"
                    onClick={() => markAlertRead(a.id)}
                    className="flex min-h-[34px] items-center gap-1 rounded-lg bg-cream px-2.5 text-xs font-semibold text-golden-dark hover:bg-cream-dark"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{t('alerts.markRead')}</span>
                  </button>
                )}
              </div>
              <p className="text-sm font-medium text-bakery-text">
                {t(a.messageKey, a.messageParams)}
              </p>
              <div className="text-[11px] text-bakery-muted">{a.createdAt}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
