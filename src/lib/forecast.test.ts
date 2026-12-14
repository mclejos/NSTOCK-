import { describe, expect, it } from 'vitest';
import { createInitialSeed } from '../data/seed';
import {
  computeConfidence,
  computeIngredientForecasts,
  getStockStatus,
  runBacktest14Days,
} from './forecast';
import { parseAndValidateSalesCsv, validatePasswordStrength } from './validation';

describe('NStock Forecast Engine', () => {
  it('seeds Low, Normal, High statuses and at least one Projected-to-run-low alert on first load', () => {
    const seed = createInitialSeed(0);
    const result = computeIngredientForecasts({
      todayISO: seed.todayISO,
      products: seed.products,
      ingredients: seed.ingredients,
      recipes: seed.recipes,
      sales: seed.sales,
      leftovers: seed.leftovers,
      deliveries: seed.deliveries,
      events: seed.events,
      weather: 'cloudy',
      multipliers: seed.multipliers,
    });

    const statuses = new Set(seed.ingredients.map((i) => getStockStatus(i)));
    expect(statuses.has('low')).toBe(true);
    expect(statuses.has('normal')).toBe(true);
    expect(statuses.has('high')).toBe(true);

    const hasProjectedLow = result.alerts.some((a) => a.type === 'projected_low');
    expect(hasProjectedLow).toBe(true);
  });

  it('rounds reorder quantity up to pack size and produces high confidence for 90 days', () => {
    const seed = createInitialSeed(0);
    const result = computeIngredientForecasts({
      todayISO: seed.todayISO,
      products: seed.products,
      ingredients: seed.ingredients,
      recipes: seed.recipes,
      sales: seed.sales,
      leftovers: seed.leftovers,
      deliveries: seed.deliveries,
      events: seed.events,
      weather: 'rainy',
      multipliers: seed.multipliers,
    });

    expect(result.confidence).toBe('high');
    expect(result.recommendations.length).toBeGreaterThan(0);

    for (const rec of result.recommendations) {
      const ing = seed.ingredients.find((i) => i.id === rec.ingredientId)!;
      expect(rec.qty % ing.packSize).toBe(0);
      expect(rec.qty).toBeGreaterThan(0);
    }
  });

  it('returns low confidence when under 30 days of data or invalidUploadFlag is true', () => {
    const seed = createInitialSeed(0);
    expect(computeConfidence(seed.sales.slice(-20), seed.todayISO, false)).toBe('low');
    expect(computeConfidence(seed.sales, seed.todayISO, true)).toBe('low');
  });

  it('computes realistic 14-day WAPE backtest accuracy', () => {
    const seed = createInitialSeed(0);
    const backtest = runBacktest14Days({
      todayISO: seed.todayISO,
      products: seed.products,
      sales: seed.sales,
      leftovers: seed.leftovers,
      events: seed.events,
      multipliers: seed.multipliers,
    });

    expect(backtest.days).toHaveLength(14);
    expect(backtest.wapeAccuracy).toBeGreaterThan(70);
    expect(backtest.wapeAccuracy).toBeLessThanOrEqual(99.5);
  });
});

describe('NStock Validation & CSV Parser', () => {
  it('detects row-level CSV errors and keeps valid rows', () => {
    const seed = createInitialSeed(0);
    const csv = [
      'date,product,qty',
      '2026-12-10,Pandesal,110',
      '2026-12-10,Pandesal,110',
      'bad-date,Ensaymada,25',
      '2026-12-10,Croissant,15',
      '2026-12-10,Monay,-5',
    ].join('\n');

    const parsed = parseAndValidateSalesCsv('broken.csv', csv.length, csv, seed.products);
    expect(parsed.fileError).toBeUndefined();
    expect(parsed.validRows).toHaveLength(1);
    expect(parsed.errorRows).toHaveLength(4);
  });

  it('validates strong passwords properly', () => {
    expect(validatePasswordStrength('Admin@123')).toBe(true);
    expect(validatePasswordStrength('weak')).toBe(false);
    expect(validatePasswordStrength('NoSymbol123')).toBe(false);
  });
});
