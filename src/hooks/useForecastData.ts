import { useMemo } from 'react';
import { useNStockStore } from '../store/useNStockStore';
import {
  computeIngredientForecasts,
  getUniqueSalesDays,
  runBacktest14Days,
} from '../lib/forecast';
import { addDays } from '../lib/date';

export function useForecastData() {
  const todayISO = useNStockStore((s) => s.todayISO);
  const products = useNStockStore((s) => s.products);
  const ingredients = useNStockStore((s) => s.ingredients);
  const recipes = useNStockStore((s) => s.recipes);
  const sales = useNStockStore((s) => s.sales);
  const leftovers = useNStockStore((s) => s.leftovers);
  const deliveries = useNStockStore((s) => s.deliveries);
  const events = useNStockStore((s) => s.events);
  const weather = useNStockStore((s) => s.weather);
  const multipliers = useNStockStore((s) => s.multipliers);
  const invalidUploadFlag = useNStockStore((s) => s.modelMeta.invalidUploadFlag);
  const recommendationDecisions = useNStockStore((s) => s.recommendationDecisions);
  const readAlertIds = useNStockStore((s) => s.readAlertIds);
  const forceInsufficientData = useNStockStore((s) => s.controls.forceInsufficientData);

  const effectiveSales = useMemo(() => {
    if (!forceInsufficientData) return sales;
    const cutoff = addDays(todayISO, -8);
    return sales.filter((s) => s.date >= cutoff);
  }, [sales, forceInsufficientData, todayISO]);

  const uniqueSalesDaysCount = useMemo(
    () => getUniqueSalesDays(effectiveSales, todayISO).length,
    [effectiveSales, todayISO]
  );

  const hasEnoughData = uniqueSalesDaysCount >= 14;

  const forecast = useMemo(() => {
    const res = computeIngredientForecasts({
      todayISO,
      products,
      ingredients,
      recipes,
      sales: effectiveSales,
      leftovers,
      deliveries,
      events,
      weather,
      multipliers,
      invalidUploadFlag,
      existingRecs: recommendationDecisions,
    });
    return {
      ...res,
      alerts: res.alerts.map((a) => ({
        ...a,
        read: readAlertIds.includes(a.id),
      })),
    };
  }, [
    todayISO,
    products,
    ingredients,
    recipes,
    effectiveSales,
    leftovers,
    deliveries,
    events,
    weather,
    multipliers,
    invalidUploadFlag,
    recommendationDecisions,
    readAlertIds,
  ]);

  const backtest = useMemo(
    () =>
      runBacktest14Days({
        todayISO,
        products,
        sales: effectiveSales,
        leftovers,
        events,
        multipliers,
      }),
    [todayISO, products, effectiveSales, leftovers, events, multipliers]
  );

  return {
    ...forecast,
    backtest,
    uniqueSalesDaysCount,
    hasEnoughData,
    effectiveSales,
  };
}
