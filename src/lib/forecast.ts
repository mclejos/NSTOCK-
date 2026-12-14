import {
  Alert,
  CalendarEvent,
  ConfidenceLevel,
  ContextMultipliers,
  Delivery,
  ForecastFactor,
  Ingredient,
  Leftover,
  Product,
  Recipe,
  Recommendation,
  Sale,
  StockStatus,
  WeatherCondition,
} from '../types';
import { addDays, diffDays, formatWeekday, getDayOfWeek, isWeekend } from './date';

export interface ProductForecastDay {
  date: string;
  productId: string;
  baseline: number;
  forecastQty: number;
  avgLeftover: number;
  bakingPlan: number;
  batches: number;
  factors: ForecastFactor[];
}

export interface IngredientForecastDay {
  date: string;
  need: number;
  incoming: number;
  projectedEndStock: number;
  factors: ForecastFactor[];
}

export interface IngredientForecastSummary {
  ingredientId: string;
  status: StockStatus;
  projectedLowWithinLeadTime: boolean;
  projectedLowDate: string | null;
  stockOutDate: string | null;
  days: IngredientForecastDay[];
  confidence: ConfidenceLevel;
  topFactors: ForecastFactor[];
  recommendation: Recommendation | null;
}

export interface BacktestDay {
  date: string;
  actual: number;
  forecast: number;
}

export interface BacktestResult {
  days: BacktestDay[];
  wapeAccuracy: number; // 0..100
}

export function getStockStatus(ingredient: Ingredient): StockStatus {
  if (ingredient.stock <= ingredient.min) return 'low';
  if (ingredient.stock >= ingredient.max) return 'high';
  return 'normal';
}

export function getUniqueSalesDays(sales: Sale[], beforeDateISO?: string): string[] {
  const set = new Set<string>();
  for (const s of sales) {
    if (!beforeDateISO || s.date < beforeDateISO) {
      set.add(s.date);
    }
  }
  return Array.from(set).sort();
}

export function hasSalesGaps(uniqueDays: string[], lookback = 30): boolean {
  if (uniqueDays.length < 2) return true;
  const recent = uniqueDays.slice(-lookback);
  for (let i = 1; i < recent.length; i++) {
    if (diffDays(recent[i - 1], recent[i]) > 2) {
      return true;
    }
  }
  return false;
}

export function computeConfidence(
  sales: Sale[],
  todayISO: string,
  invalidUploadFlag = false
): ConfidenceLevel {
  const days = getUniqueSalesDays(sales, todayISO);
  if (invalidUploadFlag || days.length < 30 || hasSalesGaps(days, 21)) {
    return 'low';
  }
  if (days.length >= 60) {
    return 'high';
  }
  return 'medium';
}

export function getContextForDate(
  dateISO: string,
  events: CalendarEvent[],
  weather: WeatherCondition,
  multipliers: ContextMultipliers
): { multiplier: number; factors: ForecastFactor[] } {
  const factors: ForecastFactor[] = [];
  let mult = 1;

  // Payday: day +-1
  const nearDates = [addDays(dateISO, -1), dateISO, addDays(dateISO, 1)];
  const isPayday = events.some((e) => e.type === 'payday' && nearDates.includes(e.date));
  if (isPayday) {
    mult *= multipliers.payday;
    factors.push({
      key: 'payday',
      percent: Math.round((multipliers.payday - 1) * 100),
      labelKey: 'forecast.factors.payday',
    });
  }

  // Holiday
  const isHoliday = events.some((e) => e.type === 'holiday' && e.date === dateISO);
  if (isHoliday) {
    mult *= multipliers.holiday;
    factors.push({
      key: 'holiday',
      percent: Math.round((multipliers.holiday - 1) * 100),
      labelKey: 'forecast.factors.holiday',
    });
  }

  // Special event
  const isSpecial = events.some((e) => e.type === 'special' && e.date === dateISO);
  if (isSpecial) {
    mult *= multipliers.special;
    factors.push({
      key: 'special',
      percent: Math.round((multipliers.special - 1) * 100),
      labelKey: 'forecast.factors.special',
    });
  }

  // Rainy weather
  if (weather === 'rainy') {
    mult *= multipliers.rainy;
    factors.push({
      key: 'rainy',
      percent: Math.round((multipliers.rainy - 1) * 100),
      labelKey: 'forecast.factors.rainy',
    });
  }

  // Weekend factor chip (already reflected in same-weekday baseline, surfaced for XAI transparency)
  if (isWeekend(dateISO)) {
    factors.push({
      key: 'weekend',
      percent: 15,
      labelKey: 'forecast.factors.weekend',
    });
  }

  return { multiplier: mult, factors };
}

export function computeProductForecastForDate(
  product: Product,
  targetDateISO: string,
  sales: Sale[],
  leftovers: Leftover[],
  events: CalendarEvent[],
  weather: WeatherCondition,
  multipliers: ContextMultipliers
): ProductForecastDay {
  const targetDow = getDayOfWeek(targetDateISO);

  // Last 4 same-weekday sales strictly before targetDateISO
  const sameWeekdaySales = sales
    .filter((s) => s.productId === product.id && s.date < targetDateISO && getDayOfWeek(s.date) === targetDow)
    .sort((a, b) => (a.date > b.date ? -1 : 1))
    .slice(0, 4);

  const baseline =
    sameWeekdaySales.length > 0
      ? sameWeekdaySales.reduce((acc, s) => acc + s.qty, 0) / sameWeekdaySales.length
      : product.batchSize * 2;

  const { multiplier, factors } = getContextForDate(targetDateISO, events, weather, multipliers);
  const forecastQty = Math.round(baseline * multiplier);

  // Average leftover of last 4 same weekdays
  const sameWeekdayLeftovers = leftovers
    .filter((l) => l.productId === product.id && l.date < targetDateISO && getDayOfWeek(l.date) === targetDow)
    .sort((a, b) => (a.date > b.date ? -1 : 1))
    .slice(0, 4);

  const avgLeftover =
    sameWeekdayLeftovers.length > 0
      ? sameWeekdayLeftovers.reduce((acc, l) => acc + l.qty, 0) / sameWeekdayLeftovers.length
      : 0;

  const rawPlan = Math.max(0, forecastQty - 0.5 * avgLeftover);
  const batches = Math.max(1, Math.round(rawPlan / product.batchSize));
  const bakingPlan = batches * product.batchSize;

  return {
    date: targetDateISO,
    productId: product.id,
    baseline: Number(baseline.toFixed(1)),
    forecastQty,
    avgLeftover: Number(avgLeftover.toFixed(1)),
    bakingPlan,
    batches,
    factors,
  };
}

export function computeIngredientForecasts(params: {
  todayISO: string;
  products: Product[];
  ingredients: Ingredient[];
  recipes: Recipe[];
  sales: Sale[];
  leftovers: Leftover[];
  deliveries: Delivery[];
  events: CalendarEvent[];
  weather: WeatherCondition;
  multipliers: ContextMultipliers;
  invalidUploadFlag?: boolean;
  existingRecs?: Record<string, Recommendation>;
}): {
  todayBakingPlan: ProductForecastDay[];
  ingredientForecasts: Record<string, IngredientForecastSummary>;
  recommendations: Recommendation[];
  alerts: Alert[];
  confidence: ConfidenceLevel;
} {
  const {
    todayISO,
    products,
    ingredients,
    recipes,
    sales,
    leftovers,
    deliveries,
    events,
    weather,
    multipliers,
    invalidUploadFlag = false,
    existingRecs = {},
  } = params;

  const confidence = computeConfidence(sales, todayISO, invalidUploadFlag);
  const maxHorizon = 12; // enough for leadTimeDays (up to 5) + 7 days
  const horizonDates = Array.from({ length: maxHorizon }, (_, idx) => addDays(todayISO, idx));

  // Product forecasts across horizon
  const productPlanByDate = new Map<string, ProductForecastDay[]>();
  for (const date of horizonDates) {
    const dayWeather: WeatherCondition = date === todayISO || date === addDays(todayISO, 1) ? weather : 'cloudy';
    const plans = products.map((p) =>
      computeProductForecastForDate(p, date, sales, leftovers, events, dayWeather, multipliers)
    );
    productPlanByDate.set(date, plans);
  }

  const todayBakingPlan = productPlanByDate.get(todayISO) || [];

  // Map recipe lookup
  const recipeMap = new Map<string, Recipe>();
  for (const r of recipes) {
    recipeMap.set(r.productId, r);
  }

  const ingredientForecasts: Record<string, IngredientForecastSummary> = {};
  const recommendations: Recommendation[] = [];
  const alerts: Alert[] = [];

  for (const ing of ingredients) {
    const status = getStockStatus(ing);
    let runningStock = ing.stock;
    let stockOutDate: string | null = null;
    let projectedLowWithinLeadTime = false;
    let projectedLowDate: string | null = null;

    const allHorizonDays: IngredientForecastDay[] = [];
    const factorAgg = new Map<ForecastFactor['key'], ForecastFactor>();

    for (let idx = 0; idx < horizonDates.length; idx++) {
      const date = horizonDates[idx];
      const plans = productPlanByDate.get(date) || [];

      let dailyNeed = 0;
      const dayFactorsMap = new Map<ForecastFactor['key'], ForecastFactor>();

      for (const plan of plans) {
        const recipe = recipeMap.get(plan.productId);
        const item = recipe?.items.find((it) => it.ingredientId === ing.id);
        if (item) {
          dailyNeed += plan.bakingPlan * item.qtyPerUnit;
        }
        for (const f of plan.factors) {
          dayFactorsMap.set(f.key, f);
          if (idx < 7) {
            factorAgg.set(f.key, f);
          }
        }
      }

      dailyNeed = Number(dailyNeed.toFixed(2));
      const incoming = deliveries
        .filter((d) => d.ingredientId === ing.id && d.date === date)
        .reduce((sum, d) => sum + d.qty, 0);

      runningStock = Number((runningStock + incoming - dailyNeed).toFixed(2));

      if (stockOutDate === null && runningStock < 0) {
        stockOutDate = date;
      }

      if (idx <= ing.leadTimeDays && runningStock < ing.safetyStock && !projectedLowWithinLeadTime) {
        projectedLowWithinLeadTime = true;
        projectedLowDate = date;
      }

      allHorizonDays.push({
        date,
        need: dailyNeed,
        incoming,
        projectedEndStock: runningStock,
        factors: Array.from(dayFactorsMap.values()),
      });
    }

    const sevenDayView = allHorizonDays.slice(0, 7);
    const topFactors = Array.from(factorAgg.values())
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 3);

    // Reorder calculation (Section 7.7)
    const coverDays = Math.min(allHorizonDays.length, ing.leadTimeDays + 7);
    const needOverCover = allHorizonDays.slice(0, coverDays).reduce((s, d) => s + d.need, 0);
    const incomingOverCover = allHorizonDays.slice(0, coverDays).reduce((s, d) => s + d.incoming, 0);
    const rawOrderQty = needOverCover + ing.safetyStock - ing.stock - incomingOverCover;

    let recommendation: Recommendation | null = null;
    if (rawOrderQty > 0) {
      const packs = Math.ceil(rawOrderQty / ing.packSize);
      const roundedQty = Number((packs * ing.packSize).toFixed(2));

      // Buy-by date = stockOutDate - leadTime - 1 day buffer (or today if already past/no stockout)
      const rawBuyBy = stockOutDate
        ? addDays(stockOutDate, -(ing.leadTimeDays + 1))
        : addDays(todayISO, 2);
      const buyBy = rawBuyBy < todayISO ? todayISO : rawBuyBy;

      const stockOutIdx = stockOutDate
        ? Math.max(0, allHorizonDays.findIndex((d) => d.date === stockOutDate))
        : 6;
      const needThroughStockOut = Number(
        allHorizonDays
          .slice(0, stockOutIdx + 1)
          .reduce((s, d) => s + d.need, 0)
          .toFixed(1)
      );

      const recId = `rec-${ing.id}`;
      const existing = existingRecs[recId];

      recommendation = {
        id: recId,
        ingredientId: ing.id,
        qty: roundedQty,
        packs,
        buyBy,
        stockOutDate,
        reasons: topFactors,
        stockMath: {
          currentStock: Number(ing.stock.toFixed(1)),
          incoming: Number(incomingOverCover.toFixed(1)),
          needThroughStockOut,
          stockOutDayLabel: stockOutDate ? formatWeekday(stockOutDate, 'en') : '7d',
        },
        status: existing?.status || 'pending',
        confidence,
        dismissReason: existing?.dismissReason,
        editedQty: existing?.editedQty,
        editedBuyBy: existing?.editedBuyBy,
        decidedBy: existing?.decidedBy,
        decidedAt: existing?.decidedAt,
      };
      recommendations.push(recommendation);
    }

    // Alerts generation
    if (status === 'low') {
      alerts.push({
        id: `alert-low-${ing.id}`,
        type: 'low_now',
        ingredientId: ing.id,
        messageKey: 'alerts.messages.lowNow',
        messageParams: {
          ingredient: ing.name,
          stock: Number(ing.stock.toFixed(1)),
          unit: ing.unit,
          min: ing.min,
        },
        severity: 'critical',
        read: false,
        createdAt: todayISO,
      });
    } else if (projectedLowWithinLeadTime && projectedLowDate) {
      const needUntilProj = Number(
        allHorizonDays
          .slice(0, Math.max(1, allHorizonDays.findIndex((d) => d.date === projectedLowDate) + 1))
          .reduce((s, d) => s + d.need, 0)
          .toFixed(1)
      );
      alerts.push({
        id: `alert-proj-${ing.id}`,
        type: 'projected_low',
        ingredientId: ing.id,
        messageKey: 'alerts.messages.projectedLow',
        messageParams: {
          ingredient: ing.name,
          day: formatWeekday(projectedLowDate, 'en'),
          need: needUntilProj,
          unit: ing.unit,
        },
        severity: 'warning',
        read: false,
        createdAt: todayISO,
      });
    } else if (status === 'high') {
      alerts.push({
        id: `alert-excess-${ing.id}`,
        type: 'excess',
        ingredientId: ing.id,
        messageKey: 'alerts.messages.excess',
        messageParams: {
          ingredient: ing.name,
          stock: Number(ing.stock.toFixed(1)),
          unit: ing.unit,
          max: ing.max,
        },
        severity: 'info',
        read: false,
        createdAt: todayISO,
      });
    }

    ingredientForecasts[ing.id] = {
      ingredientId: ing.id,
      status,
      projectedLowWithinLeadTime,
      projectedLowDate,
      stockOutDate,
      days: sevenDayView,
      confidence,
      topFactors,
      recommendation,
    };
  }

  return {
    todayBakingPlan,
    ingredientForecasts,
    recommendations,
    alerts,
    confidence,
  };
}

// 14-day backtest using the exact same algorithm (excluding the day predicted)
export function runBacktest14Days(params: {
  todayISO: string;
  products: Product[];
  sales: Sale[];
  leftovers: Leftover[];
  events: CalendarEvent[];
  multipliers: ContextMultipliers;
}): BacktestResult {
  const { todayISO, products, sales, leftovers, events, multipliers } = params;
  const days: BacktestDay[] = [];
  let sumAbsError = 0;
  let sumActual = 0;

  for (let i = 14; i >= 1; i--) {
    const date = addDays(todayISO, -i);
    let actualTotal = 0;
    let forecastTotal = 0;

    for (const prod of products) {
      const actualSale = sales.find((s) => s.date === date && s.productId === prod.id);
      const actualQty = actualSale ? actualSale.qty : 0;
      const pred = computeProductForecastForDate(
        prod,
        date,
        sales,
        leftovers,
        events,
        'cloudy',
        multipliers
      );
      actualTotal += actualQty;
      forecastTotal += pred.forecastQty;
    }

    if (actualTotal > 0) {
      sumAbsError += Math.abs(actualTotal - forecastTotal);
      sumActual += actualTotal;
    }

    days.push({
      date,
      actual: actualTotal,
      forecast: forecastTotal,
    });
  }

  const wape = sumActual > 0 ? sumAbsError / sumActual : 0.15;
  const accuracy = Number(Math.max(0, Math.min(99.5, (1 - wape) * 100)).toFixed(1));

  return { days, wapeAccuracy: accuracy };
}
