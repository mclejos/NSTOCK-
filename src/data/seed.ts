import {
  AuditEntry,
  CalendarEvent,
  ContextMultipliers,
  Delivery,
  Ingredient,
  Leftover,
  LeftoverReason,
  ModelMeta,
  Product,
  Recipe,
  Sale,
  User,
} from '../types';
import { addDays, getTodayISO, isWeekend, parseISODate } from '../lib/date';

// Deterministic PRNG (Mulberry32) so seed data is reproducible every session
function createRng(seed: number) {
  let a = seed;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const INITIAL_USERS: User[] = [
  {
    id: 'u-admin',
    name: 'Elena Reyes',
    username: 'admin',
    password: 'Admin@123',
    role: 'admin',
    active: true,
  },
  {
    id: 'u-manager',
    name: 'Marco Santos',
    username: 'manager',
    password: 'Manager@123',
    role: 'manager',
    active: true,
  },
  {
    id: 'u-staff',
    name: 'Liza Bautista',
    username: 'staff',
    password: 'Staff@123',
    role: 'staff',
    active: true,
  },
  {
    id: 'u-inactive',
    name: 'Carlo Mendoza',
    username: 'carlo',
    password: 'Staff@123',
    role: 'staff',
    active: false,
  },
];

export const INITIAL_PRODUCTS: Product[] = [
  { id: 'prod-pandesal', name: 'Pandesal', batchSize: 20, price: 5 },
  { id: 'prod-ensaymada', name: 'Ensaymada', batchSize: 12, price: 35 },
  { id: 'prod-monay', name: 'Monay', batchSize: 12, price: 12 },
  { id: 'prod-loaf', name: 'Loaf Bread', batchSize: 6, price: 85 },
  { id: 'prod-cheeseroll', name: 'Cheese Roll', batchSize: 12, price: 28 },
];

// Mix of Low (Eggs), Normal + Projected Low (Flour), Normal (Sugar, Yeast), High (Butter)
export const INITIAL_INGREDIENTS: Ingredient[] = [
  {
    id: 'ing-flour',
    name: 'Flour',
    unit: 'kg',
    stock: 48, // Normal (> min 25), but daily need ~38 kg => projected to run low within 2-day lead time!
    min: 25,
    max: 150,
    safetyStock: 35,
    leadTimeDays: 2,
    packSize: 25,
    packLabel: 'sack',
    perishable: false,
    unitCost: 48, // ₱1,200 per 25kg sack
  },
  {
    id: 'ing-sugar',
    name: 'Sugar',
    unit: 'kg',
    stock: 22, // Normal
    min: 10,
    max: 45,
    safetyStock: 12,
    leadTimeDays: 2,
    packSize: 5,
    packLabel: 'pack',
    perishable: false,
    unitCost: 82,
  },
  {
    id: 'ing-eggs',
    name: 'Eggs',
    unit: 'pcs',
    stock: 48, // Low (<= min 60)
    min: 60,
    max: 240,
    safetyStock: 90,
    leadTimeDays: 1,
    packSize: 30,
    packLabel: 'tray',
    perishable: true,
    unitCost: 8.5,
  },
  {
    id: 'ing-butter',
    name: 'Butter',
    unit: 'kg',
    stock: 24, // High (>= max 20)
    min: 6,
    max: 20,
    safetyStock: 8,
    leadTimeDays: 2,
    packSize: 2,
    packLabel: 'box',
    perishable: true,
    unitCost: 390,
  },
  {
    id: 'ing-yeast',
    name: 'Yeast',
    unit: 'kg',
    stock: 4.5, // Normal
    min: 2,
    max: 10,
    safetyStock: 3,
    leadTimeDays: 3,
    packSize: 1,
    packLabel: 'pack',
    perishable: true,
    unitCost: 320,
  },
];

// Pandesal: 100 pcs = 25 kg (1 sack) of flour => 0.25 kg per piece
export const INITIAL_RECIPES: Recipe[] = [
  {
    productId: 'prod-pandesal',
    yieldUnits: 20,
    items: [
      { ingredientId: 'ing-flour', qtyPerUnit: 0.25 },
      { ingredientId: 'ing-sugar', qtyPerUnit: 0.02 },
      { ingredientId: 'ing-eggs', qtyPerUnit: 0.15 },
      { ingredientId: 'ing-butter', qtyPerUnit: 0.012 },
      { ingredientId: 'ing-yeast', qtyPerUnit: 0.005 },
    ],
  },
  {
    productId: 'prod-ensaymada',
    yieldUnits: 12,
    items: [
      { ingredientId: 'ing-flour', qtyPerUnit: 0.08 },
      { ingredientId: 'ing-sugar', qtyPerUnit: 0.03 },
      { ingredientId: 'ing-eggs', qtyPerUnit: 0.5 },
      { ingredientId: 'ing-butter', qtyPerUnit: 0.035 },
      { ingredientId: 'ing-yeast', qtyPerUnit: 0.004 },
    ],
  },
  {
    productId: 'prod-monay',
    yieldUnits: 12,
    items: [
      { ingredientId: 'ing-flour', qtyPerUnit: 0.12 },
      { ingredientId: 'ing-sugar', qtyPerUnit: 0.015 },
      { ingredientId: 'ing-eggs', qtyPerUnit: 0.2 },
      { ingredientId: 'ing-butter', qtyPerUnit: 0.01 },
      { ingredientId: 'ing-yeast', qtyPerUnit: 0.004 },
    ],
  },
  {
    productId: 'prod-loaf',
    yieldUnits: 6,
    items: [
      { ingredientId: 'ing-flour', qtyPerUnit: 0.42 },
      { ingredientId: 'ing-sugar', qtyPerUnit: 0.035 },
      { ingredientId: 'ing-eggs', qtyPerUnit: 0.8 },
      { ingredientId: 'ing-butter', qtyPerUnit: 0.045 },
      { ingredientId: 'ing-yeast', qtyPerUnit: 0.009 },
    ],
  },
  {
    productId: 'prod-cheeseroll',
    yieldUnits: 12,
    items: [
      { ingredientId: 'ing-flour', qtyPerUnit: 0.07 },
      { ingredientId: 'ing-sugar', qtyPerUnit: 0.022 },
      { ingredientId: 'ing-eggs', qtyPerUnit: 0.35 },
      { ingredientId: 'ing-butter', qtyPerUnit: 0.025 },
      { ingredientId: 'ing-yeast', qtyPerUnit: 0.003 },
    ],
  },
];

export const INITIAL_MULTIPLIERS: ContextMultipliers = {
  payday: 1.2,
  holiday: 1.3,
  special: 1.25,
  rainy: 1.1,
};

export function generateCalendarEvents(todayISO: string): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  const baseDate = parseISODate(todayISO);
  const startYear = baseDate.getFullYear() - 1;
  const endYear = baseDate.getFullYear() + 1;

  // Paydays: 15th and 30th (or 28th in Feb) across surrounding months
  for (let offsetMonth = -4; offsetMonth <= 2; offsetMonth++) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth() + offsetMonth, 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const mStr = String(m).padStart(2, '0');
    const lastDay = new Date(y, m, 0).getDate();
    const secondPayday = Math.min(30, lastDay);

    events.push({
      id: `evt-payday-${y}-${mStr}-15`,
      date: `${y}-${mStr}-15`,
      type: 'payday',
      label: 'Mid-month Payday',
    });
    events.push({
      id: `evt-payday-${y}-${mStr}-${secondPayday}`,
      date: `${y}-${mStr}-${String(secondPayday).padStart(2, '0')}`,
      type: 'payday',
      label: 'End-of-month Payday',
    });
  }

  // Philippine holidays (Dec 24-25 Christmas, Dec 30 Rizal Day, Dec 31, Jan 1)
  for (let y = startYear; y <= endYear; y++) {
    events.push(
      { id: `evt-hol-${y}-12-24`, date: `${y}-12-24`, type: 'holiday', label: 'Christmas Eve' },
      { id: `evt-hol-${y}-12-25`, date: `${y}-12-25`, type: 'holiday', label: 'Christmas Day' },
      { id: `evt-hol-${y}-12-30`, date: `${y}-12-30`, type: 'holiday', label: 'Rizal Day' },
      { id: `evt-hol-${y}-12-31`, date: `${y}-12-31`, type: 'holiday', label: "New Year's Eve" },
      { id: `evt-hol-${y}-01-01`, date: `${y}-01-01`, type: 'holiday', label: "New Year's Day" },
      { id: `evt-hol-${y}-06-12`, date: `${y}-06-12`, type: 'holiday', label: 'Independence Day' },
      { id: `evt-hol-${y}-11-01`, date: `${y}-11-01`, type: 'holiday', label: "All Saints' Day" }
    );
  }

  // Ensure there is a payday or special event within the next 3 days so XAI factor chips shine during live demo
  const nearSpecialDate = addDays(todayISO, 2);
  events.push({
    id: `evt-special-${nearSpecialDate}`,
    date: nearSpecialDate,
    type: 'special',
    label: 'The Grove Weekend Market',
  });

  // Deduplicate by id
  const seen = new Set<string>();
  return events.filter((e) => {
    if (seen.has(e.id)) return false;
    seen.add(e.id);
    return true;
  });
}

export function generateSeedSales(todayISO: string, events: CalendarEvent[]): Sale[] {
  const rng = createRng(20261214);
  const sales: Sale[] = [];
  const baseByProduct: Record<string, number> = {
    'prod-pandesal': 100,
    'prod-ensaymada': 38,
    'prod-monay': 42,
    'prod-loaf': 16,
    'prod-cheeseroll': 30,
  };

  const eventMap = new Map<string, CalendarEvent[]>();
  for (const e of events) {
    const list = eventMap.get(e.date) || [];
    list.push(e);
    eventMap.set(e.date, list);
  }

  // 90 days ending yesterday
  for (let i = 90; i >= 1; i--) {
    const date = addDays(todayISO, -i);
    const weekendLift = isWeekend(date) ? 1.16 : 1.0;

    // Check payday +-1 and holidays
    const nearbyDates = [addDays(date, -1), date, addDays(date, 1)];
    const hasPayday = nearbyDates.some((d) => (eventMap.get(d) || []).some((e) => e.type === 'payday'));
    const hasHoliday = (eventMap.get(date) || []).some((e) => e.type === 'holiday');
    const hasSpecial = (eventMap.get(date) || []).some((e) => e.type === 'special');

    let mult = weekendLift;
    if (hasPayday) mult *= 1.2;
    if (hasHoliday) mult *= 1.3;
    if (hasSpecial) mult *= 1.22;

    for (const prod of INITIAL_PRODUCTS) {
      const base = baseByProduct[prod.id] || 20;
      const noise = 0.92 + rng() * 0.16; // +-8% noise
      const qty = Math.max(2, Math.round(base * mult * noise));
      sales.push({ date, productId: prod.id, qty });
    }
  }

  return sales;
}

export function generateSeedLeftovers(todayISO: string): Leftover[] {
  const rng = createRng(987654);
  const leftovers: Leftover[] = [];
  const reasons: LeftoverReason[] = ['unsold', 'unsold', 'unsold', 'burnt', 'dropped', 'expired'];

  for (let i = 14; i >= 1; i--) {
    const date = addDays(todayISO, -i);
    // 2 to 3 leftover entries per day
    const productsToLog = [
      INITIAL_PRODUCTS[0],
      INITIAL_PRODUCTS[i % INITIAL_PRODUCTS.length],
    ];
    const uniqueProds = Array.from(new Map(productsToLog.map((p) => [p.id, p])).values());
    uniqueProds.forEach((prod, idx) => {
      const qty = prod.id === 'prod-pandesal' ? Math.floor(4 + rng() * 10) : Math.floor(1 + rng() * 5);
      const reason = reasons[Math.floor(rng() * reasons.length)];
      leftovers.push({
        id: `lo-${date}-${idx}`,
        date,
        productId: prod.id,
        qty,
        reason,
      });
    });
  }
  return leftovers;
}

export function generateSeedDeliveries(todayISO: string): Delivery[] {
  return [
    {
      id: 'del-1',
      ingredientId: 'ing-sugar',
      qty: 15,
      date: addDays(todayISO, -2),
      supplier: 'Victorias Sugar Trading',
    },
    {
      id: 'del-2',
      ingredientId: 'ing-butter',
      qty: 12,
      date: addDays(todayISO, -1),
      supplier: 'Magnolia Dairy Dist.',
    },
    {
      id: 'del-3',
      ingredientId: 'ing-flour',
      qty: 25,
      date: addDays(todayISO, 1),
      supplier: 'Manila Flour Mills',
    },
  ];
}

export function generateSeedAudit(todayISO: string): AuditEntry[] {
  const yesterday = addDays(todayISO, -1);
  return [
    {
      id: 'aud-1',
      ts: `${yesterday}T18:10:00.000Z`,
      userId: 'u-staff',
      userName: 'Liza Bautista',
      action: 'leftover_entry',
      entity: 'Pandesal',
      details: 'Recorded 8 pcs unsold at closing',
    },
    {
      id: 'aud-2',
      ts: `${yesterday}T19:05:00.000Z`,
      userId: 'u-manager',
      userName: 'Marco Santos',
      action: 'sales_import',
      entity: 'POS Sync',
      details: 'Synced 5 daily product sales records',
    },
    {
      id: 'aud-3',
      ts: `${todayISO}T06:00:00.000Z`,
      userId: 'u-admin',
      userName: 'Elena Reyes',
      action: 'forecast_run',
      entity: '7-Day Forecast',
      details: 'Generated morning demand & reorder recommendations',
    },
  ];
}

export function createInitialSeed(offsetDays = 0) {
  const todayISO = getTodayISO(offsetDays);
  const events = generateCalendarEvents(todayISO);
  const sales = generateSeedSales(todayISO, events);
  const leftovers = generateSeedLeftovers(todayISO);
  const deliveries = generateSeedDeliveries(todayISO);
  const auditLog = generateSeedAudit(todayISO);
  const modelMeta: ModelMeta = {
    lastTrainedAt: addDays(todayISO, -5),
    wapeAccuracy: 91.4,
    previousAccuracy: 88.9,
    retrainCount: 1,
    invalidUploadFlag: false,
  };

  return {
    todayISO,
    users: INITIAL_USERS.map((u) => ({ ...u })),
    products: INITIAL_PRODUCTS.map((p) => ({ ...p })),
    ingredients: INITIAL_INGREDIENTS.map((i) => ({ ...i })),
    recipes: INITIAL_RECIPES.map((r) => ({ ...r, items: r.items.map((it) => ({ ...it })) })),
    events,
    sales,
    leftovers,
    deliveries,
    auditLog,
    multipliers: { ...INITIAL_MULTIPLIERS },
    modelMeta,
  };
}
