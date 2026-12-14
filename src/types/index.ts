export type Role = 'admin' | 'manager' | 'staff';

export type Language = 'en' | 'tl';

export type StockStatus = 'low' | 'normal' | 'high';

export type WeatherCondition = 'sunny' | 'cloudy' | 'rainy';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export interface User {
  id: string;
  name: string;
  username: string;
  password: string;
  role: Role;
  active: boolean;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  stock: number;
  min: number;
  max: number;
  safetyStock: number;
  leadTimeDays: number;
  packSize: number;
  packLabel: string; // e.g. "sack", "pack", "tray", "box"
  perishable: boolean;
  unitCost: number; // PHP
}

export interface Product {
  id: string;
  name: string;
  batchSize: number;
  price: number; // PHP
}

export interface RecipeItem {
  ingredientId: string;
  qtyPerUnit: number;
}

export interface Recipe {
  productId: string;
  yieldUnits: number;
  items: RecipeItem[];
}

export interface Sale {
  date: string; // YYYY-MM-DD
  productId: string;
  qty: number;
}

export type LeftoverReason = 'unsold' | 'burnt' | 'expired' | 'dropped';

export interface Leftover {
  id: string;
  date: string; // YYYY-MM-DD
  productId: string;
  qty: number;
  reason: LeftoverReason;
}

export interface Delivery {
  id: string;
  ingredientId: string;
  qty: number;
  date: string; // YYYY-MM-DD
  supplier?: string;
}

export type AlertType = 'low_now' | 'projected_low' | 'excess';
export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface Alert {
  id: string;
  type: AlertType;
  ingredientId: string;
  messageKey: string;
  messageParams?: Record<string, string | number>;
  severity: AlertSeverity;
  read: boolean;
  createdAt: string;
}

export type RecommendationStatus = 'pending' | 'approved' | 'edited' | 'dismissed';

export interface ForecastFactor {
  key: 'payday' | 'weekend' | 'holiday' | 'special' | 'rainy';
  percent: number;
  labelKey: string;
}

export interface Recommendation {
  id: string;
  ingredientId: string;
  qty: number;
  packs: number;
  buyBy: string; // YYYY-MM-DD
  stockOutDate: string | null;
  reasons: ForecastFactor[];
  stockMath: {
    currentStock: number;
    incoming: number;
    needThroughStockOut: number;
    stockOutDayLabel: string;
  };
  status: RecommendationStatus;
  confidence: ConfidenceLevel;
  dismissReason?: string;
  editedQty?: number;
  editedBuyBy?: string;
  decidedBy?: string;
  decidedAt?: string;
}

export interface AuditEntry {
  id: string;
  ts: string; // ISO string
  userId: string;
  userName: string;
  action: string;
  entity: string;
  details: string;
}

export type CalendarEventType = 'payday' | 'holiday' | 'special';

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  type: CalendarEventType;
  label: string;
}

export interface ContextMultipliers {
  payday: number; // default 1.2
  holiday: number; // default 1.3
  special: number; // default 1.25
  rainy: number; // default 1.1
}

export interface ModelMeta {
  lastTrainedAt: string;
  wapeAccuracy: number;
  previousAccuracy: number | null;
  retrainCount: number;
  invalidUploadFlag: boolean;
}

export interface PrototypeControls {
  simulateOffline: boolean;
  simulateServerError: boolean;
  simulateTimeout: boolean;
  slowNetwork: boolean;
  forceInsufficientData: boolean;
  dateOffsetDays: number;
  posFailMode: 'random' | 'always_fail' | 'always_succeed';
}

export interface QueuedMutation {
  id: string;
  label: string;
  createdAt: string;
  actionType: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}
