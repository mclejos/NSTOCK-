import { CloudOff, RefreshCw, WifiOff } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useI18n } from '../i18n';

export function OfflineBanner() {
  const simulateOffline = useNStockStore((s) => s.controls.simulateOffline);
  const queuedCount = useNStockStore((s) => s.queuedMutations.length);
  const { t } = useI18n();

  if (!simulateOffline) return null;

  return (
    <div className="bg-amber-800 px-3.5 py-2 text-xs font-medium text-white">
      <div className="flex items-center gap-2">
        <WifiOff className="h-4 w-4 shrink-0" />
        <span className="flex-1">{t('network.offlineBanner')}</span>
      </div>
      {queuedCount > 0 && (
        <div className="mt-1 pl-6 text-[11px] font-semibold text-amber-200">
          {t('network.queuedCount', { count: queuedCount })}
        </div>
      )}
    </div>
  );
}

export function CantReachServerCard({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <div className="bakery-card flex flex-col items-center py-8 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-status-low">
        <CloudOff className="h-6 w-6" />
      </span>
      <h3 className="mt-3 text-base font-bold text-bakery-text">{t('network.cantReachTitle')}</h3>
      <p className="mt-1 max-w-[280px] text-sm text-bakery-muted">{t('network.cantReachBody')}</p>
      <button type="button" onClick={onRetry} className="btn-primary mt-4">
        <RefreshCw className="h-4 w-4" />
        <span>{t('app.retry')}</span>
      </button>
    </div>
  );
}
