import { Info, Sparkles } from 'lucide-react';
import { Ingredient } from '../types';
import { IngredientForecastSummary } from '../lib/forecast';
import { formatShortDate, formatWeekday } from '../lib/date';
import { useI18n } from '../i18n';
import { ConfidenceBadge } from './ConfidenceBadge';

interface WhyCardProps {
  ingredient: Ingredient;
  summary: IngredientForecastSummary;
}

export function WhyCard({ ingredient, summary }: WhyCardProps) {
  const { lang, t } = useI18n();
  const rec = summary.recommendation;

  const factorStrings = summary.topFactors.map((f) =>
    t(f.labelKey, { pct: f.percent })
  );
  const reasonsJoined =
    factorStrings.length > 0 ? factorStrings.join(', ') : t('forecast.normalDemand');

  const stockOutDay = summary.stockOutDate
    ? formatWeekday(summary.stockOutDate, lang)
    : '';

  const mainSentence =
    rec && summary.stockOutDate
      ? t('forecast.orderAdvice', {
          packs: rec.packs,
          packLabel: ingredient.packLabel,
          qty: rec.qty,
          unit: ingredient.unit,
          ingredient: ingredient.name,
          buyBy: formatShortDate(rec.buyBy, lang),
          reasons: reasonsJoined,
          stockOutDay,
        })
      : t('forecast.healthyAdvice', {
          ingredient: ingredient.name,
          reasons: reasonsJoined,
        });

  return (
    <div className="rounded-card border-2 border-golden/35 bg-gradient-to-br from-[#FFFDF7] to-cream p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-golden text-white">
            <Sparkles className="h-4 w-4" />
          </span>
          <h3 className="text-base font-bold text-bakery-text">{t('forecast.whyTitle')}</h3>
        </div>
        <ConfidenceBadge level={summary.confidence} />
      </div>

      <p className="mt-3 text-sm leading-relaxed text-bakery-text">{mainSentence}</p>

      {/* Top 3 factor chips */}
      {summary.topFactors.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {summary.topFactors.map((f) => (
            <span
              key={f.key}
              className="inline-flex items-center rounded-full bg-cream-dark px-2.5 py-1 text-xs font-semibold text-golden-dark border border-golden/25"
            >
              {t(f.labelKey, { pct: f.percent })}
            </span>
          ))}
        </div>
      )}

      {/* Stock math breakdown */}
      <div className="mt-3 rounded-xl bg-white/85 p-3 border border-bakery-border/70">
        <div className="text-xs font-bold uppercase tracking-wide text-bakery-muted">
          {t('forecast.stockMathLabel')}
        </div>
        <p className="mt-0.5 text-sm font-medium text-bakery-text">
          {rec
            ? t('forecast.stockMathValue', {
                stock: rec.stockMath.currentStock,
                incoming: rec.stockMath.incoming,
                need: rec.stockMath.needThroughStockOut,
                unit: ingredient.unit,
                day: summary.stockOutDate ? formatWeekday(summary.stockOutDate, lang) : '7d',
              })
            : t('forecast.noStockOut', {
                stock: Number(ingredient.stock.toFixed(1)),
                unit: ingredient.unit,
              })}
        </p>
      </div>

      {summary.confidence === 'low' && (
        <div className="mt-3 rounded-xl bg-red-50 p-2.5 text-xs font-medium text-status-low border border-red-200">
          {t('forecast.lowConfidenceWarning')}
        </div>
      )}

      {/* Required disclaimer */}
      <div className="mt-3 flex items-center gap-1.5 text-xs text-bakery-muted">
        <Info className="h-3.5 w-3.5 shrink-0" />
        <span>{t('forecast.disclaimer')}</span>
      </div>
    </div>
  );
}
