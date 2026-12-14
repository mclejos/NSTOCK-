import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Database, RefreshCw, Sparkles, Target } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useForecastData } from '../hooks/useForecastData';
import { useI18n } from '../i18n';
import { KpiCard } from '../components/KpiCard';

export function RetrainPage() {
  const modelMeta = useNStockStore((s) => s.modelMeta);
  const retrainModel = useNStockStore((s) => s.retrainModel);
  const { uniqueSalesDaysCount, hasEnoughData } = useForecastData();
  const { t } = useI18n();

  const [stage, setStage] = useState<'cleaning' | 'learning' | 'validating' | null>(null);
  const [result, setResult] = useState<{ before: number; after: number } | null>(null);

  async function handleRetrain() {
    if (!hasEnoughData) return;
    setResult(null);
    const res = await retrainModel((s) => setStage(s));
    setStage(null);
    if (res) setResult(res);
  }

  const stageIdx = stage === 'cleaning' ? 1 : stage === 'learning' ? 2 : stage === 'validating' ? 3 : 0;

  return (
    <div className="space-y-4 p-4">
      <div>
        <h1 className="text-xl font-bold text-bakery-text">{t('retrain.title')}</h1>
        <p className="text-xs text-bakery-muted">{t('retrain.subtitle')}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <KpiCard
          label={t('retrain.currentAccuracy')}
          value={`${modelMeta.wapeAccuracy}%`}
          subtext={`${t('retrain.lastTrained')}: ${modelMeta.lastTrainedAt}`}
          icon={<Target className="h-4 w-4" />}
          accent="green"
        />
        <KpiCard
          label={t('retrain.dataDays')}
          value={t('retrain.daysCount', { count: uniqueSalesDaysCount })}
          subtext="Min 14 days"
          icon={<Database className="h-4 w-4" />}
          accent={hasEnoughData ? 'blue' : 'red'}
        />
      </div>

      {!hasEnoughData ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 space-y-1.5"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-status-low">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{t('retrain.blockedTitle')}</span>
          </div>
          <p className="text-xs leading-relaxed text-red-800">
            {t('retrain.blockedBody', { count: uniqueSalesDaysCount })}
          </p>
        </div>
      ) : (
        <div className="bakery-card space-y-4">
          <button
            type="button"
            onClick={handleRetrain}
            disabled={stage !== null}
            className="btn-primary w-full"
          >
            <RefreshCw className={`h-5 w-5 ${stage ? 'animate-spin' : ''}`} />
            <span>{stage ? t('retrain.retraining') : t('retrain.retrainBtn')}</span>
          </button>

          {/* Staged progress */}
          {stage && (
            <div className="space-y-2.5 rounded-xl bg-cream p-3.5 border border-bakery-border">
              {(
                [
                  ['cleaning', t('retrain.stages.cleaning'), 1],
                  ['learning', t('retrain.stages.learning'), 2],
                  ['validating', t('retrain.stages.validating'), 3],
                ] as const
              ).map(([key, label, idx]) => {
                const done = stageIdx > idx;
                const active = stage === key;
                return (
                  <div key={key} className="flex items-center gap-2.5 text-sm">
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-status-normal shrink-0" />
                    ) : (
                      <span
                        className={`h-3.5 w-3.5 rounded-full border-2 shrink-0 ${
                          active ? 'border-golden bg-golden animate-pulse' : 'border-bakery-border'
                        }`}
                      />
                    )}
                    <span
                      className={
                        active
                          ? 'font-bold text-golden-dark'
                          : done
                            ? 'font-medium text-status-normal'
                            : 'text-bakery-muted'
                      }
                    >
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Before / After comparison */}
          {result && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-status-normal mb-3">
                <Sparkles className="h-4 w-4" />
                <span>{t('retrain.beforeAfter')}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl bg-white p-3 border border-green-100">
                  <div className="text-xs text-bakery-muted">{t('retrain.before')}</div>
                  <div className="mt-1 text-xl font-bold text-bakery-text">{result.before}%</div>
                </div>
                <div className="rounded-xl bg-white p-3 border border-green-200">
                  <div className="text-xs text-status-normal font-semibold">{t('retrain.after')}</div>
                  <div className="mt-1 text-xl font-bold text-status-normal">{result.after}%</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
