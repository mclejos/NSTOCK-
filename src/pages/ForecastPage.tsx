import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, Cloud, CloudRain, Database, RefreshCw, Sun, Table2, Upload } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useForecastData } from '../hooks/useForecastData';
import { useI18n } from '../i18n';
import { formatShortDate } from '../lib/date';
import { mockRequest } from '../lib/mockApi';
import { WeatherCondition } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { ForecastNeedChart } from '../components/ForecastChart';
import { WhyCard } from '../components/WhyCard';
import { EmptyState } from '../components/EmptyState';
import { SkeletonCard } from '../components/Skeleton';
import { CantReachServerCard } from '../components/OfflineBanner';

export function ForecastPage() {
  const ingredients = useNStockStore((s) => s.ingredients);
  const weather = useNStockStore((s) => s.weather);
  const setWeather = useNStockStore((s) => s.setWeather);
  const controls = useNStockStore((s) => s.controls);
  const { ingredientForecasts, hasEnoughData } = useForecastData();
  const { lang, t } = useI18n();
  const navigate = useNavigate();

  const [selectedId, setSelectedId] = useState(ingredients[0]?.id || '');
  const [dataView, setDataView] = useState<'chart' | 'table'>('chart');
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (!ingredients.some((i) => i.id === selectedId) && ingredients[0]) {
      setSelectedId(ingredients[0].id);
    }
  }, [ingredients, selectedId]);

  async function refreshForecast() {
    setLoading(true);
    setLoadFailed(false);
    try {
      await mockRequest(() => true, controls);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }

  const selectedIng = ingredients.find((i) => i.id === selectedId) || ingredients[0];
  const summary = selectedIng ? ingredientForecasts[selectedIng.id] : undefined;

  const weatherOptions: Array<{ key: WeatherCondition; icon: typeof Sun; label: string }> = [
    { key: 'sunny', icon: Sun, label: t('weather.sunny') },
    { key: 'cloudy', icon: Cloud, label: t('weather.cloudy') },
    { key: 'rainy', icon: CloudRain, label: t('weather.rainy') },
  ];

  return (
    <div className="space-y-3.5 p-4">
      {/* Header + compact refresh */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-bakery-text">{t('forecast.title')}</h1>
        <button
          type="button"
          onClick={refreshForecast}
          disabled={loading}
          className="flex h-9 w-9 min-h-[36px] items-center justify-center rounded-full border border-bakery-border bg-white text-golden hover:bg-cream"
          aria-label="Refresh"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Ingredient selector chips with status dot */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {ingredients.map((ing) => {
          const active = ing.id === selectedIng?.id;
          const sum = ingredientForecasts[ing.id];
          const dotColor =
            sum?.status === 'low'
              ? 'bg-status-low'
              : sum?.projectedLowWithinLeadTime
                ? 'bg-amber-500'
                : sum?.status === 'high'
                  ? 'bg-status-high'
                  : 'bg-status-normal';

          return (
            <button
              key={ing.id}
              type="button"
              onClick={() => setSelectedId(ing.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'border-golden bg-golden text-white shadow-sm'
                  : 'border-bakery-border bg-white text-bakery-text hover:bg-cream-dark'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${active ? 'bg-white' : dotColor}`}
                aria-hidden="true"
              />
              <span>{ing.name}</span>
            </button>
          );
        })}
      </div>

      {/* Compact inline weather strip */}
      <div className="flex items-center gap-1.5 rounded-2xl bg-cream-dark/80 p-1">
        {weatherOptions.map((opt) => {
          const Icon = opt.icon;
          const active = weather === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setWeather(opt.key)}
              className={`flex flex-1 min-h-[36px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold transition-colors ${
                active ? 'bg-white text-golden-dark shadow-sm' : 'text-bakery-muted hover:text-bakery-text'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-3">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
        </div>
      ) : loadFailed ? (
        <CantReachServerCard onRetry={refreshForecast} />
      ) : !hasEnoughData ? (
        <EmptyState
          icon={<Database className="h-6 w-6" />}
          title={t('forecast.notEnoughDataTitle')}
          body={t('forecast.notEnoughDataBody')}
          action={
            <button type="button" onClick={() => navigate('/upload')} className="btn-primary">
              <Upload className="h-4 w-4" />
              <span>{t('forecast.goToUpload')}</span>
            </button>
          }
        />
      ) : selectedIng && summary ? (
        <>
          {/* Compact stock line */}
          <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 border border-bakery-border/70 shadow-sm">
            <div>
              <span className="text-base font-bold text-bakery-text">
                {selectedIng.stock} {selectedIng.unit}
              </span>
              <span className="ml-2 text-xs text-bakery-muted">
                min {selectedIng.min} · max {selectedIng.max}
              </span>
            </div>
            <StatusBadge
              status={
                summary.status === 'low'
                  ? 'low'
                  : summary.projectedLowWithinLeadTime
                    ? 'projected_low'
                    : summary.status
              }
              compact
            />
          </div>

          {/* Why? XAI card front and center */}
          <WhyCard ingredient={selectedIng} summary={summary} />

          {/* Clean toggle between Chart and Daily Table */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-cream-dark p-1">
              <button
                type="button"
                onClick={() => setDataView('chart')}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-colors ${
                  dataView === 'chart' ? 'bg-white text-golden-dark shadow-sm' : 'text-bakery-muted'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span>7-Day Chart</span>
              </button>
              <button
                type="button"
                onClick={() => setDataView('table')}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-colors ${
                  dataView === 'table' ? 'bg-white text-golden-dark shadow-sm' : 'text-bakery-muted'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>{t('forecast.dailyTableTitle')}</span>
              </button>
            </div>

            {dataView === 'chart' ? (
              <ForecastNeedChart data={summary.days} unit={selectedIng.unit} />
            ) : (
              <div className="bakery-card overflow-hidden p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-cream text-bakery-muted">
                      <tr>
                        <th className="px-3 py-2.5 font-semibold">{t('forecast.colDate')}</th>
                        <th className="px-3 py-2.5 font-semibold">{t('forecast.colNeed')}</th>
                        <th className="px-3 py-2.5 font-semibold">{t('forecast.colProjected')}</th>
                        <th className="px-3 py-2.5 font-semibold">{t('forecast.colFactors')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-bakery-border/60">
                      {summary.days.map((d) => (
                        <tr key={d.date} className="bg-white">
                          <td className="px-3 py-2.5 font-medium text-bakery-text whitespace-nowrap">
                            {formatShortDate(d.date, lang)}
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-bakery-text whitespace-nowrap">
                            {d.need} {selectedIng.unit}
                          </td>
                          <td
                            className={`px-3 py-2.5 font-semibold whitespace-nowrap ${
                              d.projectedEndStock < 0
                                ? 'text-status-low'
                                : d.projectedEndStock < selectedIng.safetyStock
                                  ? 'text-amber-700'
                                  : 'text-status-normal'
                            }`}
                          >
                            {d.projectedEndStock} {selectedIng.unit}
                          </td>
                          <td className="px-3 py-2.5">
                            {d.factors.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {d.factors.map((f) => (
                                  <span
                                    key={f.key}
                                    className="rounded bg-cream-dark px-1.5 py-0.5 text-[10px] font-semibold text-golden-dark"
                                  >
                                    {t(f.labelKey, { pct: f.percent })}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-bakery-muted">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
