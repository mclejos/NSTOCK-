import { create } from 'zustand';
import {
  AuditEntry,
  CalendarEvent,
  ContextMultipliers,
  Delivery,
  Ingredient,
  Language,
  Leftover,
  LeftoverReason,
  ModelMeta,
  Product,
  PrototypeControls,
  QueuedMutation,
  Recipe,
  Recommendation,
  Role,
  Sale,
  ToastMessage,
  User,
  WeatherCondition,
} from '../types';
import { createInitialSeed } from '../data/seed';
import { getTodayISO } from '../lib/date';
import { MockApiError, mockRequest } from '../lib/mockApi';
import { runBacktest14Days } from '../lib/forecast';
import { translate } from '../i18n';

const STORAGE_LANG_KEY = 'nstock_lang';

function loadSavedLang(): Language {
  try {
    const v = sessionStorage.getItem(STORAGE_LANG_KEY);
    if (v === 'en' || v === 'tl') return v;
  } catch {
    // ignore
  }
  return 'en';
}

interface NStockState {
  // Language & UI
  lang: Language;
  toasts: ToastMessage[];
  notificationsOpen: boolean;
  prototypePanelOpen: boolean;
  readAlertIds: string[];

  // Auth & Session
  currentUser: User | null;
  failedLoginAttempts: number;
  lockoutUntil: number | null;
  lastActivityTs: number;
  sessionWarningSeconds: number | null;

  // Domain Data
  todayISO: string;
  users: User[];
  products: Product[];
  ingredients: Ingredient[];
  recipes: Recipe[];
  events: CalendarEvent[];
  sales: Sale[];
  leftovers: Leftover[];
  deliveries: Delivery[];
  auditLog: AuditEntry[];
  multipliers: ContextMultipliers;
  modelMeta: ModelMeta;
  weather: WeatherCondition;
  recommendationDecisions: Record<string, Recommendation>;

  // Prototype controls & offline queue
  controls: PrototypeControls;
  queuedMutations: QueuedMutation[];

  // Actions
  toggleLang: () => void;
  addToast: (type: ToastMessage['type'], message: string) => void;
  removeToast: (id: string) => void;
  setNotificationsOpen: (open: boolean) => void;
  setPrototypePanelOpen: (open: boolean) => void;
  setWeather: (w: WeatherCondition) => void;
  markAlertRead: (alertId: string) => void;
  markAllAlertsRead: (alertIds: string[]) => void;

  // Auth
  login: (
    username: string,
    password: string
  ) => Promise<{ ok: boolean; errorKey?: string; params?: Record<string, string | number> }>;
  logout: (reason?: 'manual' | 'inactivity') => void;
  touchActivity: () => void;
  triggerSessionWarning: () => void;
  dismissSessionWarning: () => void;
  tickSessionWarning: () => void;

  // Audit helper
  logAudit: (action: string, entity: string, details: string, actor?: User | null) => void;

  // Domain mutations (all async via mockApi)
  decideRecommendation: (
    rec: Recommendation,
    decision: 'approved' | 'edited' | 'dismissed',
    payload?: { qty?: number; buyBy?: string; dismissReason?: string }
  ) => Promise<boolean>;

  updateStockCount: (ingredientId: string, newCount: number, reason: string) => Promise<boolean>;
  recordLeftover: (productId: string, qty: number, date: string, reason: LeftoverReason) => Promise<boolean>;
  recordDelivery: (ingredientId: string, qty: number, date: string, supplier: string) => Promise<boolean>;

  importSalesRows: (rows: Sale[], hadErrors: boolean, sourceLabel?: string) => Promise<boolean>;
  syncFromPos: () => Promise<{ ok: boolean; count: number }>;

  // Settings
  updateRecipe: (productId: string, yieldUnits: number, items: Recipe['items']) => Promise<boolean>;
  addCalendarEvent: (evt: Omit<CalendarEvent, 'id'>) => Promise<boolean>;
  deleteCalendarEvent: (id: string) => Promise<boolean>;
  updateIngredientThresholds: (
    ingredientId: string,
    patch: Pick<Ingredient, 'min' | 'max' | 'safetyStock' | 'leadTimeDays' | 'packSize'>
  ) => Promise<boolean>;
  deleteIngredient: (ingredientId: string) => Promise<boolean>;
  addProduct: (prod: Omit<Product, 'id'>) => Promise<boolean>;
  updateProduct: (id: string, patch: Partial<Omit<Product, 'id'>>) => Promise<boolean>;

  // Admin
  retrainModel: (onStage?: (stage: 'cleaning' | 'learning' | 'validating') => void) => Promise<{ before: number; after: number } | null>;
  addUser: (user: Omit<User, 'id' | 'active'>) => Promise<boolean>;
  updateUserRole: (userId: string, role: Role) => Promise<boolean>;
  toggleUserActive: (userId: string) => Promise<boolean>;

  // Prototype tools
  updateControl: <K extends keyof PrototypeControls>(key: K, value: PrototypeControls[K]) => void;
  jumpDatePlusOne: () => void;
  resetDemoData: () => void;
}

const initialSeed = createInitialSeed(0);

const defaultControls: PrototypeControls = {
  simulateOffline: false,
  simulateServerError: false,
  simulateTimeout: false,
  slowNetwork: false,
  forceInsufficientData: false,
  dateOffsetDays: 0,
  posFailMode: 'random',
};

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useNStockStore = create<NStockState>((set, get) => ({
  lang: loadSavedLang(),
  toasts: [],
  notificationsOpen: false,
  prototypePanelOpen: false,
  readAlertIds: [],

  currentUser: null,
  failedLoginAttempts: 0,
  lockoutUntil: null,
  lastActivityTs: Date.now(),
  sessionWarningSeconds: null,

  todayISO: initialSeed.todayISO,
  users: initialSeed.users,
  products: initialSeed.products,
  ingredients: initialSeed.ingredients,
  recipes: initialSeed.recipes,
  events: initialSeed.events,
  sales: initialSeed.sales,
  leftovers: initialSeed.leftovers,
  deliveries: initialSeed.deliveries,
  auditLog: initialSeed.auditLog,
  multipliers: initialSeed.multipliers,
  modelMeta: initialSeed.modelMeta,
  weather: 'cloudy',
  recommendationDecisions: {},

  controls: { ...defaultControls },
  queuedMutations: [],

  toggleLang: () => {
    const next: Language = get().lang === 'en' ? 'tl' : 'en';
    try {
      sessionStorage.setItem(STORAGE_LANG_KEY, next);
    } catch {
      // ignore
    }
    set({ lang: next });
  },

  addToast: (type, message) => {
    const id = makeId('toast');
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, type, message }] }));
    setTimeout(() => {
      get().removeToast(id);
    }, 4200);
  },

  removeToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  setNotificationsOpen: (open) => set({ notificationsOpen: open }),
  setPrototypePanelOpen: (open) => set({ prototypePanelOpen: open }),
  setWeather: (weather) => set({ weather }),

  markAlertRead: (alertId) =>
    set((s) => ({
      readAlertIds: s.readAlertIds.includes(alertId) ? s.readAlertIds : [...s.readAlertIds, alertId],
    })),

  markAllAlertsRead: (alertIds) =>
    set((s) => ({
      readAlertIds: Array.from(new Set([...s.readAlertIds, ...alertIds])),
    })),

  logAudit: (action, entity, details, actor) => {
    const user = actor ?? get().currentUser;
    const entry: AuditEntry = {
      id: makeId('aud'),
      ts: new Date().toISOString(),
      userId: user?.id || 'system',
      userName: user?.name || 'System',
      action,
      entity,
      details,
    };
    set((s) => ({ auditLog: [entry, ...s.auditLog] }));
  },

  login: async (
    username,
    password
  ): Promise<{ ok: boolean; errorKey?: string; params?: Record<string, string | number> }> => {
    const state = get();
    const now = Date.now();
    if (state.lockoutUntil && now < state.lockoutUntil) {
      const seconds = Math.ceil((state.lockoutUntil - now) / 1000);
      return { ok: false, errorKey: 'login.errors.lockedOut', params: { seconds } };
    }

    const trimmedUser = username.trim().toLowerCase();
    if (!trimmedUser || !password) {
      return { ok: false, errorKey: 'login.errors.emptyFields' };
    }

    try {
      const matched = await mockRequest(
        () => state.users.find((u) => u.username.toLowerCase() === trimmedUser),
        state.controls
      );

      if (!matched || matched.password !== password) {
        const nextAttempts = state.failedLoginAttempts + 1;
        if (nextAttempts >= 5) {
          set({ failedLoginAttempts: 0, lockoutUntil: Date.now() + 60_000 });
          return { ok: false, errorKey: 'login.errors.lockedOut', params: { seconds: 60 } };
        }
        set({ failedLoginAttempts: nextAttempts });
        return {
          ok: false,
          errorKey: 'login.errors.invalidCredentials',
          params: { remaining: 5 - nextAttempts },
        };
      }

      if (!matched.active) {
        return { ok: false, errorKey: 'login.errors.deactivated' };
      }

      set({
        currentUser: matched,
        failedLoginAttempts: 0,
        lockoutUntil: null,
        lastActivityTs: Date.now(),
        sessionWarningSeconds: null,
      });
      get().logAudit('login', 'Session', `Signed in as ${matched.role}`, matched);
      return { ok: true };
    } catch (err) {
      const lang = get().lang;
      if (err instanceof MockApiError) {
        if (err.code === 'OFFLINE') {
          get().addToast('error', translate(lang, 'network.cantReachBody'));
        } else if (err.code === 'TIMEOUT') {
          get().addToast('error', translate(lang, 'network.timeoutError'));
        } else {
          get().addToast('error', translate(lang, 'network.serverError'));
        }
      }
      return { ok: false };
    }
  },

  logout: (reason = 'manual') => {
    const user = get().currentUser;
    if (user) {
      get().logAudit(
        'logout',
        'Session',
        reason === 'inactivity' ? 'Auto-logged out after inactivity' : 'Signed out',
        user
      );
    }
    const lang = get().lang;
    set({ currentUser: null, sessionWarningSeconds: null, notificationsOpen: false });
    if (reason === 'inactivity') {
      get().addToast('warning', translate(lang, 'session.expiredToast'));
    }
  },

  touchActivity: () => {
    if (get().sessionWarningSeconds === null) {
      set({ lastActivityTs: Date.now() });
    }
  },

  triggerSessionWarning: () => {
    if (get().currentUser) {
      set({ sessionWarningSeconds: 30 });
    }
  },

  dismissSessionWarning: () => {
    set({ sessionWarningSeconds: null, lastActivityTs: Date.now() });
  },

  tickSessionWarning: () => {
    const sec = get().sessionWarningSeconds;
    if (sec === null) return;
    if (sec <= 1) {
      get().logout('inactivity');
    } else {
      set({ sessionWarningSeconds: sec - 1 });
    }
  },

  decideRecommendation: async (rec, decision, payload) => {
    const state = get();
    const lang = state.lang;
    const ing = state.ingredients.find((i) => i.id === rec.ingredientId);
    const ingName = ing?.name || rec.ingredientId;

    // Optimistic update
    const prevDecisions = { ...state.recommendationDecisions };
    const updatedRec: Recommendation = {
      ...rec,
      status: decision,
      editedQty: payload?.qty ?? rec.editedQty,
      editedBuyBy: payload?.buyBy ?? rec.editedBuyBy,
      dismissReason: payload?.dismissReason ?? rec.dismissReason,
      decidedBy: state.currentUser?.name,
      decidedAt: new Date().toISOString(),
    };

    set({
      recommendationDecisions: {
        ...prevDecisions,
        [rec.id]: updatedRec,
      },
    });

    try {
      await mockRequest(() => true, state.controls);
      const detail =
        decision === 'approved'
          ? `Approved ${rec.qty} ${ing?.unit || ''} by ${rec.buyBy}`
          : decision === 'edited'
            ? `Edited to ${payload?.qty} ${ing?.unit || ''} by ${payload?.buyBy}`
            : `Dismissed: ${payload?.dismissReason || ''}`;
      get().logAudit('restock_decision', ingName, detail);
      get().addToast(
        'success',
        translate(lang, `reorder.toasts.${decision}`, { ingredient: ingName })
      );
      return true;
    } catch (err) {
      if (err instanceof MockApiError && err.code === 'OFFLINE') {
        // Keep optimistic change & queue for sync
        set((s) => ({
          queuedMutations: [
            ...s.queuedMutations,
            {
              id: makeId('q'),
              label: `Reorder ${decision}: ${ingName}`,
              createdAt: new Date().toISOString(),
              actionType: 'restock_decision',
            },
          ],
        }));
        get().logAudit('restock_decision', ingName, `[Offline queued] ${decision}`);
        get().addToast('warning', translate(lang, 'network.queuedSaveToast'));
        return true;
      }
      // Roll back optimistic UI on 500 or timeout
      set({ recommendationDecisions: prevDecisions });
      const msgKey =
        err instanceof MockApiError && err.code === 'TIMEOUT'
          ? 'network.timeoutError'
          : 'network.serverError';
      get().addToast('error', translate(lang, msgKey));
      return false;
    }
  },

  updateStockCount: async (ingredientId, newCount, reason) => {
    const state = get();
    const lang = state.lang;
    const prevIngredients = state.ingredients;
    const target = prevIngredients.find((i) => i.id === ingredientId);
    if (!target) return false;

    const oldStock = target.stock;
    set({
      ingredients: prevIngredients.map((i) =>
        i.id === ingredientId ? { ...i, stock: newCount } : i
      ),
    });

    try {
      await mockRequest(() => true, state.controls);
      get().logAudit(
        'stock_adjustment',
        target.name,
        `Updated from ${oldStock} to ${newCount} ${target.unit}${reason ? ` (${reason})` : ''}`
      );
      get().addToast('success', translate(lang, 'stock.count.success', { ingredient: target.name }));
      return true;
    } catch (err) {
      if (err instanceof MockApiError && err.code === 'OFFLINE') {
        set((s) => ({
          queuedMutations: [
            ...s.queuedMutations,
            {
              id: makeId('q'),
              label: `Stock count: ${target.name} → ${newCount}`,
              createdAt: new Date().toISOString(),
              actionType: 'stock_adjustment',
            },
          ],
        }));
        get().logAudit('stock_adjustment', target.name, `[Offline queued] ${oldStock} → ${newCount}`);
        get().addToast('warning', translate(lang, 'network.queuedSaveToast'));
        return true;
      }
      set({ ingredients: prevIngredients });
      get().addToast(
        'error',
        translate(lang, err instanceof MockApiError && err.code === 'TIMEOUT' ? 'network.timeoutError' : 'network.serverError')
      );
      return false;
    }
  },

  recordLeftover: async (productId, qty, date, reason) => {
    const state = get();
    const lang = state.lang;
    const prod = state.products.find((p) => p.id === productId);
    const entry: Leftover = { id: makeId('lo'), date, productId, qty, reason };
    const prev = state.leftovers;
    set({ leftovers: [entry, ...prev] });

    try {
      await mockRequest(() => true, state.controls);
      get().logAudit('leftover_entry', prod?.name || productId, `Recorded ${qty} pcs (${reason}) on ${date}`);
      get().addToast(
        'success',
        translate(lang, 'stock.leftovers.success', { qty, product: prod?.name || '' })
      );
      return true;
    } catch (err) {
      if (err instanceof MockApiError && err.code === 'OFFLINE') {
        set((s) => ({
          queuedMutations: [
            ...s.queuedMutations,
            {
              id: makeId('q'),
              label: `Leftover: ${prod?.name || productId} (${qty})`,
              createdAt: new Date().toISOString(),
              actionType: 'leftover_entry',
            },
          ],
        }));
        get().logAudit('leftover_entry', prod?.name || productId, `[Offline queued] ${qty} pcs (${reason})`);
        get().addToast('warning', translate(lang, 'network.queuedSaveToast'));
        return true;
      }
      set({ leftovers: prev });
      get().addToast(
        'error',
        translate(lang, err instanceof MockApiError && err.code === 'TIMEOUT' ? 'network.timeoutError' : 'network.serverError')
      );
      return false;
    }
  },

  recordDelivery: async (ingredientId, qty, date, supplier) => {
    const state = get();
    const lang = state.lang;
    const ing = state.ingredients.find((i) => i.id === ingredientId);
    if (!ing) return false;

    const entry: Delivery = { id: makeId('del'), ingredientId, qty, date, supplier };
    const prevDeliveries = state.deliveries;
    const prevIngredients = state.ingredients;
    const isTodayOrPast = date <= state.todayISO;

    set({
      deliveries: [entry, ...prevDeliveries],
      ingredients: isTodayOrPast
        ? prevIngredients.map((i) => (i.id === ingredientId ? { ...i, stock: Number((i.stock + qty).toFixed(2)) } : i))
        : prevIngredients,
    });

    try {
      await mockRequest(() => true, state.controls);
      get().logAudit(
        'delivery_recorded',
        ing.name,
        `+${qty} ${ing.unit} on ${date}${supplier ? ` from ${supplier}` : ''}`
      );
      get().addToast(
        'success',
        translate(lang, 'stock.deliveries.success', { qty, unit: ing.unit, ingredient: ing.name })
      );
      return true;
    } catch (err) {
      if (err instanceof MockApiError && err.code === 'OFFLINE') {
        set((s) => ({
          queuedMutations: [
            ...s.queuedMutations,
            {
              id: makeId('q'),
              label: `Delivery: ${ing.name} (+${qty})`,
              createdAt: new Date().toISOString(),
              actionType: 'delivery_recorded',
            },
          ],
        }));
        get().addToast('warning', translate(lang, 'network.queuedSaveToast'));
        return true;
      }
      set({ deliveries: prevDeliveries, ingredients: prevIngredients });
      get().addToast(
        'error',
        translate(lang, err instanceof MockApiError && err.code === 'TIMEOUT' ? 'network.timeoutError' : 'network.serverError')
      );
      return false;
    }
  },

  importSalesRows: async (rows, hadErrors, sourceLabel = 'CSV Upload') => {
    const state = get();
    const lang = state.lang;
    try {
      await mockRequest(() => true, state.controls);
      // Upsert by date+productId
      const map = new Map<string, Sale>();
      for (const s of state.sales) {
        map.set(`${s.date}::${s.productId}`, s);
      }
      for (const r of rows) {
        map.set(`${r.date}::${r.productId}`, r);
      }
      set((s) => ({
        sales: Array.from(map.values()),
        modelMeta: { ...s.modelMeta, invalidUploadFlag: hadErrors },
      }));
      get().logAudit(
        'sales_import',
        sourceLabel,
        `Imported ${rows.length} sales row(s)${hadErrors ? ' (partial import with errors)' : ''}`
      );
      get().addToast('success', translate(lang, 'upload.importSuccess', { count: rows.length }));
      return true;
    } catch (err) {
      get().addToast(
        'error',
        translate(
          lang,
          err instanceof MockApiError && err.code === 'OFFLINE'
            ? 'network.cantReachBody'
            : err instanceof MockApiError && err.code === 'TIMEOUT'
              ? 'network.timeoutError'
              : 'network.serverError'
        )
      );
      return false;
    }
  },

  syncFromPos: async () => {
    const state = get();
    const lang = state.lang;
    try {
      const ok = await mockRequest(() => {
        if (state.controls.posFailMode === 'always_fail') return false;
        if (state.controls.posFailMode === 'always_succeed') return true;
        return Math.random() > 0.45;
      }, state.controls);

      if (!ok) {
        get().addToast('error', translate(lang, 'upload.posSyncFailed'));
        return { ok: false, count: 0 };
      }

      // Generate today's sales for each product
      const syncedRows: Sale[] = state.products.map((p, idx) => ({
        date: state.todayISO,
        productId: p.id,
        qty: p.id === 'prod-pandesal' ? 108 : 20 + idx * 8,
      }));

      const map = new Map<string, Sale>();
      for (const s of state.sales) map.set(`${s.date}::${s.productId}`, s);
      for (const r of syncedRows) map.set(`${r.date}::${r.productId}`, r);

      set({ sales: Array.from(map.values()) });
      get().logAudit('sales_import', 'POS Sync', `Synced ${syncedRows.length} product sales for ${state.todayISO}`);
      get().addToast('success', translate(lang, 'upload.posSyncSuccess', { count: syncedRows.length }));
      return { ok: true, count: syncedRows.length };
    } catch {
      get().addToast('error', translate(lang, 'upload.posSyncFailed'));
      return { ok: false, count: 0 };
    }
  },

  updateRecipe: async (productId, yieldUnits, items) => {
    const state = get();
    const lang = state.lang;
    const prod = state.products.find((p) => p.id === productId);
    try {
      await mockRequest(() => true, state.controls);
      set((s) => ({
        recipes: s.recipes.some((r) => r.productId === productId)
          ? s.recipes.map((r) => (r.productId === productId ? { productId, yieldUnits, items } : r))
          : [...s.recipes, { productId, yieldUnits, items }],
      }));
      get().logAudit('edit_recipe', prod?.name || productId, `Updated recipe (yield ${yieldUnits})`);
      get().addToast('success', translate(lang, 'settings.recipes.saved', { product: prod?.name || '' }));
      return true;
    } catch {
      get().addToast('error', translate(lang, 'network.serverError'));
      return false;
    }
  },

  addCalendarEvent: async (evt) => {
    const state = get();
    const lang = state.lang;
    try {
      await mockRequest(() => true, state.controls);
      const newEvt: CalendarEvent = { ...evt, id: makeId('evt') };
      set((s) => ({ events: [newEvt, ...s.events] }));
      get().logAudit('add_calendar_event', evt.label, `${evt.type} on ${evt.date}`);
      get().addToast('success', translate(lang, 'settings.events.added'));
      return true;
    } catch {
      get().addToast('error', translate(lang, 'network.serverError'));
      return false;
    }
  },

  deleteCalendarEvent: async (id) => {
    const state = get();
    const lang = state.lang;
    const target = state.events.find((e) => e.id === id);
    try {
      await mockRequest(() => true, state.controls);
      set((s) => ({ events: s.events.filter((e) => e.id !== id) }));
      get().logAudit('delete_calendar_event', target?.label || id, `Removed ${target?.date || ''}`);
      get().addToast('success', translate(lang, 'settings.events.deleted'));
      return true;
    } catch {
      get().addToast('error', translate(lang, 'network.serverError'));
      return false;
    }
  },

  updateIngredientThresholds: async (ingredientId, patch) => {
    const state = get();
    const lang = state.lang;
    const target = state.ingredients.find((i) => i.id === ingredientId);
    if (!target) return false;
    try {
      await mockRequest(() => true, state.controls);
      set((s) => ({
        ingredients: s.ingredients.map((i) => (i.id === ingredientId ? { ...i, ...patch } : i)),
      }));
      get().logAudit(
        'edit_ingredient',
        target.name,
        `min=${patch.min}, max=${patch.max}, safety=${patch.safetyStock}, lead=${patch.leadTimeDays}d, pack=${patch.packSize}`
      );
      get().addToast('success', translate(lang, 'settings.thresholds.saved', { ingredient: target.name }));
      return true;
    } catch {
      get().addToast('error', translate(lang, 'network.serverError'));
      return false;
    }
  },

  deleteIngredient: async (ingredientId) => {
    const state = get();
    const lang = state.lang;
    const target = state.ingredients.find((i) => i.id === ingredientId);
    if (!target) return false;
    try {
      await mockRequest(() => true, state.controls);
      set((s) => ({
        ingredients: s.ingredients.filter((i) => i.id !== ingredientId),
      }));
      get().logAudit('delete_ingredient', target.name, 'Removed ingredient from active tracking');
      get().addToast('success', `${target.name} removed.`);
      return true;
    } catch {
      get().addToast('error', translate(lang, 'network.serverError'));
      return false;
    }
  },

  addProduct: async (prod) => {
    const state = get();
    const lang = state.lang;
    try {
      await mockRequest(() => true, state.controls);
      const id = makeId('prod');
      const newProd: Product = { ...prod, id };
      set((s) => ({
        products: [...s.products, newProd],
        recipes: [
          ...s.recipes,
          {
            productId: id,
            yieldUnits: prod.batchSize,
            items: s.ingredients.map((i) => ({ ingredientId: i.id, qtyPerUnit: 0.05 })),
          },
        ],
      }));
      get().logAudit('create_product', prod.name, `Batch ${prod.batchSize}, ₱${prod.price}`);
      get().addToast('success', translate(lang, 'settings.products.added', { name: prod.name }));
      return true;
    } catch {
      get().addToast('error', translate(lang, 'network.serverError'));
      return false;
    }
  },

  updateProduct: async (id, patch) => {
    const state = get();
    const lang = state.lang;
    const existing = state.products.find((p) => p.id === id);
    if (!existing) return false;
    try {
      await mockRequest(() => true, state.controls);
      const name = patch.name || existing.name;
      set((s) => ({
        products: s.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      get().logAudit('edit_product', name, `Updated product settings`);
      get().addToast('success', translate(lang, 'settings.products.updated', { name }));
      return true;
    } catch {
      get().addToast('error', translate(lang, 'network.serverError'));
      return false;
    }
  },

  retrainModel: async (onStage) => {
    const state = get();
    const lang = state.lang;
    try {
      onStage?.('cleaning');
      await mockRequest(() => true, state.controls);
      onStage?.('learning');
      await mockRequest(() => true, state.controls);
      onStage?.('validating');
      await mockRequest(() => true, state.controls);

      const beforeBacktest = runBacktest14Days({
        todayISO: state.todayISO,
        products: state.products,
        sales: state.sales,
        leftovers: state.leftovers,
        events: state.events,
        multipliers: state.multipliers,
      });

      // Gently nudge multipliers for realistic calibration effect
      const nudged: ContextMultipliers = {
        payday: Number((state.multipliers.payday + (state.modelMeta.retrainCount % 2 === 0 ? 0.01 : -0.01)).toFixed(2)),
        holiday: state.multipliers.holiday,
        special: Number((state.multipliers.special - 0.01).toFixed(2)),
        rainy: state.multipliers.rainy,
      };

      const afterBacktest = runBacktest14Days({
        todayISO: state.todayISO,
        products: state.products,
        sales: state.sales,
        leftovers: state.leftovers,
        events: state.events,
        multipliers: nudged,
      });

      const before = beforeBacktest.wapeAccuracy;
      const after = Number(
        Math.min(97.8, Math.max(before + 0.6, afterBacktest.wapeAccuracy)).toFixed(1)
      );

      set((s) => ({
        multipliers: nudged,
        modelMeta: {
          lastTrainedAt: s.todayISO,
          previousAccuracy: before,
          wapeAccuracy: after,
          retrainCount: s.modelMeta.retrainCount + 1,
          invalidUploadFlag: false,
        },
      }));

      get().logAudit('forecast_run', 'Retrain Model', `Retrained model: WAPE accuracy ${before}% → ${after}%`);
      get().addToast('success', translate(lang, 'retrain.successToast', { after }));
      return { before, after };
    } catch {
      get().addToast('error', translate(lang, 'network.serverError'));
      return null;
    }
  },

  addUser: async (user) => {
    const state = get();
    const lang = state.lang;
    try {
      await mockRequest(() => true, state.controls);
      const newUser: User = { ...user, id: makeId('u'), active: true };
      set((s) => ({ users: [...s.users, newUser] }));
      get().logAudit('create_user', newUser.username, `Added ${newUser.name} (${newUser.role})`);
      get().addToast('success', translate(lang, 'users.added', { username: newUser.username }));
      return true;
    } catch {
      get().addToast('error', translate(lang, 'network.serverError'));
      return false;
    }
  },

  updateUserRole: async (userId, role) => {
    const state = get();
    const lang = state.lang;
    const target = state.users.find((u) => u.id === userId);
    if (!target) return false;
    try {
      await mockRequest(() => true, state.controls);
      set((s) => ({
        users: s.users.map((u) => (u.id === userId ? { ...u, role } : u)),
      }));
      get().logAudit('edit_user', target.username, `Changed role from ${target.role} to ${role}`);
      get().addToast('success', translate(lang, 'users.updated', { username: target.username }));
      return true;
    } catch {
      get().addToast('error', translate(lang, 'network.serverError'));
      return false;
    }
  },

  toggleUserActive: async (userId) => {
    const state = get();
    const lang = state.lang;
    const target = state.users.find((u) => u.id === userId);
    if (!target) return false;
    if (state.currentUser?.id === userId) {
      get().addToast('error', translate(lang, 'users.cannotDeactivateSelf'));
      return false;
    }
    try {
      await mockRequest(() => true, state.controls);
      const nextActive = !target.active;
      set((s) => ({
        users: s.users.map((u) => (u.id === userId ? { ...u, active: nextActive } : u)),
      }));
      get().logAudit(
        nextActive ? 'reactivate_user' : 'deactivate_user',
        target.username,
        nextActive ? 'Reactivated account' : 'Deactivated account'
      );
      get().addToast(
        'success',
        translate(lang, nextActive ? 'users.reactivated' : 'users.deactivated', {
          username: target.username,
        })
      );
      return true;
    } catch {
      get().addToast('error', translate(lang, 'network.serverError'));
      return false;
    }
  },

  updateControl: (key, value) => {
    const prevOffline = get().controls.simulateOffline;
    const queuedCount = get().queuedMutations.length;
    set((s) => ({
      controls: { ...s.controls, [key]: value },
    }));
    // When transitioning from offline -> online, drain queued mutations!
    if (key === 'simulateOffline' && prevOffline && value === false && queuedCount > 0) {
      const lang = get().lang;
      set({ queuedMutations: [] });
      get().addToast('success', translate(lang, 'network.syncedToast', { count: queuedCount }));
    }
  },

  jumpDatePlusOne: () => {
    const nextOffset = get().controls.dateOffsetDays + 1;
    const nextToday = getTodayISO(nextOffset);
    set((s) => ({
      todayISO: nextToday,
      controls: { ...s.controls, dateOffsetDays: nextOffset },
      recommendationDecisions: {},
    }));
    get().logAudit('forecast_run', 'Date Simulation', `Advanced simulated date to ${nextToday}`);
  },

  resetDemoData: () => {
    const fresh = createInitialSeed(0);
    const lang = get().lang;
    set({
      todayISO: fresh.todayISO,
      users: fresh.users,
      products: fresh.products,
      ingredients: fresh.ingredients,
      recipes: fresh.recipes,
      events: fresh.events,
      sales: fresh.sales,
      leftovers: fresh.leftovers,
      deliveries: fresh.deliveries,
      auditLog: fresh.auditLog,
      multipliers: fresh.multipliers,
      modelMeta: fresh.modelMeta,
      weather: 'cloudy',
      recommendationDecisions: {},
      readAlertIds: [],
      controls: { ...defaultControls },
      queuedMutations: [],
      failedLoginAttempts: 0,
      lockoutUntil: null,
    });
    get().addToast('info', translate(lang, 'proto.resetToast'));
  },
}));
