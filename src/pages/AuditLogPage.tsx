import { useMemo, useState } from 'react';
import { ScrollText } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useI18n } from '../i18n';
import { EmptyState } from '../components/EmptyState';

export function AuditLogPage() {
  const auditLog = useNStockStore((s) => s.auditLog);
  const { t } = useI18n();

  const [userFilter, setUserFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');

  const uniqueUsers = useMemo(
    () => Array.from(new Set(auditLog.map((a) => a.userName))).sort(),
    [auditLog]
  );
  const uniqueActions = useMemo(
    () => Array.from(new Set(auditLog.map((a) => a.action))).sort(),
    [auditLog]
  );

  const filtered = auditLog.filter((entry) => {
    if (userFilter !== 'all' && entry.userName !== userFilter) return false;
    if (actionFilter !== 'all' && entry.action !== actionFilter) return false;
    return true;
  });

  return (
    <div className="space-y-4 p-4">
      <div>
        <h1 className="text-xl font-bold text-bakery-text">{t('audit.title')}</h1>
        <p className="text-xs text-bakery-muted">{t('audit.subtitle')}</p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 gap-2.5">
        <select
          aria-label={t('audit.filterUser')}
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
          className="input-base text-xs"
        >
          <option value="all">
            {t('audit.filterUser')}: {t('app.all')}
          </option>
          {uniqueUsers.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>

        <select
          aria-label={t('audit.filterAction')}
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="input-base text-xs"
        >
          <option value="all">
            {t('audit.filterAction')}: {t('app.all')}
          </option>
          {uniqueActions.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-6 w-6" />}
          title={t('audit.title')}
          body={t('audit.empty')}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((entry) => (
            <div key={entry.id} className="bakery-card p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-cream-dark px-2 py-0.5 font-mono text-[11px] font-bold text-golden-dark">
                  {entry.action}
                </span>
                <span className="text-[11px] text-bakery-muted">
                  {new Date(entry.ts).toLocaleString()}
                </span>
              </div>
              <div className="text-sm font-bold text-bakery-text">
                {entry.entity}{' '}
                <span className="font-normal text-bakery-muted">· {entry.userName}</span>
              </div>
              <p className="text-xs text-bakery-muted">{entry.details}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
