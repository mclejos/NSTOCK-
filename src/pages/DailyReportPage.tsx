import { useState } from 'react';
import { Calendar, Download, FileBarChart2 } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useForecastData } from '../hooks/useForecastData';
import { useI18n } from '../i18n';
import { addDays } from '../lib/date';
import { StatusBadge } from '../components/StatusBadge';
import { ForecastVsActualChart } from '../components/ForecastChart';

export function DailyReportPage() {
  const todayISO = useNStockStore((s) => s.todayISO);
  const products = useNStockStore((s) => s.products);
  const ingredients = useNStockStore((s) => s.ingredients);
  const sales = useNStockStore((s) => s.sales);
  const leftovers = useNStockStore((s) => s.leftovers);
  const addToast = useNStockStore((s) => s.addToast);
  const { ingredientForecasts, alerts, backtest } = useForecastData();
  const { t } = useI18n();

  // Default to yesterday since 90-day seeded sales end yesterday
  const [selectedDate, setSelectedDate] = useState(addDays(todayISO, -1));

  const daySales = sales.filter((s) => s.date === selectedDate);
  const dayLeftovers = leftovers.filter((l) => l.date === selectedDate);

  const totalRevenue = daySales.reduce((sum, s) => {
    const p = products.find((pr) => pr.id === s.productId);
    return sum + s.qty * (p?.price || 0);
  }, 0);

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-bakery-text">{t('report.title')}</h1>
        <button
          type="button"
          onClick={() => addToast('info', t('report.exportToast'))}
          className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-bakery-border bg-white px-3 text-xs font-bold text-golden hover:bg-cream"
        >
          <Download className="h-4 w-4" />
          <span>{t('report.exportBtn')}</span>
        </button>
      </div>

      {/* Date picker */}
      <div className="bakery-card flex items-center gap-3 p-3">
        <Calendar className="h-5 w-5 text-golden shrink-0" />
        <div className="flex-1">
          <label htmlFor="report-date" className="block text-xs font-semibold text-bakery-muted">
            {t('report.selectDate')}
          </label>
          <input
            id="report-date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-bakery-border px-2.5 py-1.5 text-sm font-semibold text-bakery-text min-h-[40px]"
          />
        </div>
      </div>

      {/* Sales by product */}
      <div className="bakery-card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-bold text-bakery-text">{t('report.salesByProduct')}</h2>
          <span className="rounded-lg bg-cream-dark px-2.5 py-1 text-xs font-bold text-golden-dark">
            {t('report.totalRevenue')}: ₱{totalRevenue.toLocaleString()}
          </span>
        </div>
        {daySales.length === 0 ? (
          <p className="py-4 text-center text-xs text-bakery-muted">{t('report.noSalesForDate')}</p>
        ) : (
          <div className="divide-y divide-bakery-border/60">
            {daySales.map((s) => {
              const p = products.find((pr) => pr.id === s.productId);
              const rev = s.qty * (p?.price || 0);
              return (
                <div key={s.productId} className="flex items-center justify-between py-2 text-sm">
                  <span className="font-semibold text-bakery-text">{p?.name || s.productId}</span>
                  <div className="text-right">
                    <span className="font-bold text-bakery-text">{s.qty} pcs</span>
                    <span className="ml-2 text-xs text-bakery-muted">₱{rev.toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Leftovers & Waste */}
      <div className="bakery-card">
        <h2 className="mb-2 text-sm font-bold text-bakery-text">{t('report.leftoversWaste')}</h2>
        {dayLeftovers.length === 0 ? (
          <p className="py-3 text-center text-xs text-bakery-muted">
            {t('report.noLeftoversForDate')}
          </p>
        ) : (
          <div className="divide-y divide-bakery-border/60">
            {dayLeftovers.map((l) => {
              const p = products.find((pr) => pr.id === l.productId);
              return (
                <div key={l.id} className="flex items-center justify-between py-2 text-xs">
                  <span className="font-semibold text-bakery-text">
                    {p?.name || l.productId} · {t(`stock.leftovers.reasons.${l.reason}`)}
                  </span>
                  <span className="font-bold text-status-low">{l.qty} pcs</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Stock statuses */}
      <div className="bakery-card">
        <h2 className="mb-2 text-sm font-bold text-bakery-text">{t('report.stockStatuses')}</h2>
        <div className="divide-y divide-bakery-border/60">
          {ingredients.map((ing) => (
            <div key={ing.id} className="flex items-center justify-between py-2 text-xs">
              <span className="font-semibold text-bakery-text">
                {ing.name} ({ing.stock} {ing.unit})
              </span>
              <StatusBadge status={ingredientForecasts[ing.id]?.status || 'normal'} compact />
            </div>
          ))}
        </div>
      </div>

      {/* Alerts triggered */}
      <div className="bakery-card">
        <div className="mb-2 flex items-center gap-1.5">
          <FileBarChart2 className="h-4 w-4 text-golden" />
          <h2 className="text-sm font-bold text-bakery-text">
            {t('report.alertsTriggered')} ({alerts.length})
          </h2>
        </div>
        <div className="space-y-1.5">
          {alerts.map((a) => (
            <div key={a.id} className="rounded-xl bg-cream/60 px-3 py-2 text-xs text-bakery-text">
              {t(a.messageKey, a.messageParams)}
            </div>
          ))}
        </div>
      </div>

      {/* Forecast vs Actual */}
      <ForecastVsActualChart
        data={backtest.days}
        title={`${t('report.forecastAccuracy')}: ${backtest.wapeAccuracy}%`}
      />
    </div>
  );
}
