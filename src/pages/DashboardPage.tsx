import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  ChevronRight,
  Croissant,
  Flame,
  Package,
  RefreshCw,
  ScrollText,
  ShoppingCart,
  Target,
  Trash2,
  TrendingDown,
  Upload,
  Users,
} from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useForecastData } from '../hooks/useForecastData';
import { useI18n } from '../i18n';
import { addDays } from '../lib/date';
import { KpiCard } from '../components/KpiCard';
import { StatusBadge } from '../components/StatusBadge';
import { ForecastVsActualChart } from '../components/ForecastChart';

export function DashboardPage() {
  const user = useNStockStore((s) => s.currentUser);
  if (!user) return null;

  if (user.role === 'admin') return <AdminDashboard />;
  if (user.role === 'manager') return <ManagerDashboard />;
  return <StaffDashboard />;
}

function AdminDashboard() {
  const user = useNStockStore((s) => s.currentUser)!;
  const ingredients = useNStockStore((s) => s.ingredients);
  const leftovers = useNStockStore((s) => s.leftovers);
  const users = useNStockStore((s) => s.users);
  const todayISO = useNStockStore((s) => s.todayISO);
  const modelMeta = useNStockStore((s) => s.modelMeta);
  const { ingredientForecasts, alerts, recommendations } = useForecastData();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [showAllStock, setShowAllStock] = useState(false);

  const attentionIngredients = ingredients.filter((ing) => {
    const f = ingredientForecasts[ing.id];
    return f?.status === 'low' || f?.projectedLowWithinLeadTime;
  });
  const displayedIngredients = showAllStock ? ingredients : attentionIngredients.length > 0 ? attentionIngredients : ingredients.slice(0, 3);
  const pendingRecs = recommendations.filter((r) => r.status === 'pending').length;

  const weekAgo = addDays(todayISO, -7);
  const waste7d = leftovers
    .filter((l) => l.date >= weekAgo)
    .reduce((sum, l) => sum + l.qty, 0);
  const activeUsersCount = users.filter((u) => u.active).length;

  return (
    <div className="space-y-4 p-4">
      <div>
        <h1 className="text-xl font-bold text-bakery-text">
          {t('dashboard.greeting', { name: user.name.split(' ')[0] })}
        </h1>
        <p className="text-xs text-bakery-muted">{todayISO}</p>
      </div>

      {/* Hero action banner if reorders pending */}
      {pendingRecs > 0 && (
        <button
          type="button"
          onClick={() => navigate('/reorder')}
          className="flex w-full items-center justify-between gap-3 rounded-2xl bg-golden px-4 py-3.5 text-left text-white shadow-card transition-transform active:scale-[0.99]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
              <ShoppingCart className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold">{pendingRecs} {t('nav.reorder')}</div>
              <div className="text-xs text-cream/90 truncate">{t('reorder.subtitle')}</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0" />
        </button>
      )}

      {/* 2x2 KPI grid */}
      <div className="grid grid-cols-2 gap-3">
        <KpiCard
          label={t('dashboard.admin.lowStockKpi')}
          value={attentionIngredients.length}
          subtext={`${alerts.length} ${t('nav.alerts').toLowerCase()}`}
          icon={<AlertTriangle className="h-4 w-4" />}
          accent={attentionIngredients.length > 0 ? 'red' : 'green'}
          onClick={() => navigate('/alerts')}
        />
        <KpiCard
          label={t('dashboard.admin.accuracyKpi')}
          value={`${modelMeta.wapeAccuracy}%`}
          subtext="WAPE (14d)"
          icon={<Target className="h-4 w-4" />}
          accent="green"
          onClick={() => navigate('/retrain')}
        />
        <KpiCard
          label={t('dashboard.admin.wasteKpi')}
          value={`${waste7d} pcs`}
          subtext={t('stock.tabs.leftovers')}
          icon={<Trash2 className="h-4 w-4" />}
          accent="golden"
          onClick={() => navigate('/report')}
        />
        <KpiCard
          label={t('dashboard.admin.usersKpi')}
          value={activeUsersCount}
          subtext={`${users.length} total`}
          icon={<Users className="h-4 w-4" />}
          accent="blue"
          onClick={() => navigate('/users')}
        />
      </div>

      {/* Focused Stock Summary (attention items first, expandable) */}
      <div className="bakery-card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-bold text-bakery-text">
            {t('dashboard.admin.stockSummary')}
          </h2>
          <button
            type="button"
            onClick={() => setShowAllStock((v) => !v)}
            className="text-xs font-bold text-golden hover:underline min-h-[32px]"
          >
            {showAllStock ? 'Less' : `${t('app.all')} (${ingredients.length})`}
          </button>
        </div>
        <div className="divide-y divide-bakery-border/60">
          {displayedIngredients.map((ing) => {
            const sum = ingredientForecasts[ing.id];
            return (
              <div
                key={ing.id}
                onClick={() => navigate('/forecast')}
                className="flex cursor-pointer items-center justify-between py-2.5 gap-2"
              >
                <div>
                  <div className="text-sm font-semibold text-bakery-text">{ing.name}</div>
                  <div className="text-xs text-bakery-muted">
                    {ing.stock} {ing.unit}
                  </div>
                </div>
                <StatusBadge
                  status={
                    sum?.status === 'low'
                      ? 'low'
                      : sum?.projectedLowWithinLeadTime
                        ? 'projected_low'
                        : sum?.status || 'normal'
                  }
                  compact
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact grouped Owner Tools card */}
      <div className="bakery-card p-2">
        <div className="px-2.5 pt-1.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-bakery-muted">
          {t('dashboard.admin.adminShortcuts')}
        </div>
        <div className="divide-y divide-bakery-border/50">
          {[
            { to: '/retrain', title: t('nav.retrain'), icon: RefreshCw },
            { to: '/users', title: t('nav.users'), icon: Users },
            { to: '/audit', title: t('nav.audit'), icon: ScrollText },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-cream"
              >
                <Icon className="h-4 w-4 text-golden shrink-0" />
                <span className="flex-1 text-sm font-semibold text-bakery-text">{item.title}</span>
                <ChevronRight className="h-4 w-4 text-bakery-muted shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ManagerDashboard() {
  const user = useNStockStore((s) => s.currentUser)!;
  const products = useNStockStore((s) => s.products);
  const ingredients = useNStockStore((s) => s.ingredients);
  const sales = useNStockStore((s) => s.sales);
  const todayISO = useNStockStore((s) => s.todayISO);
  const { todayBakingPlan, ingredientForecasts, alerts, recommendations, backtest } = useForecastData();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [view, setView] = useState<'today' | 'trends'>('today');

  const pendingRecs = recommendations.filter((r) => r.status === 'pending').length;
  const urgentAlerts = alerts.filter((a) => a.type === 'low_now' || a.type === 'projected_low');

  // 7d best sellers & slow movers
  const weekAgo = addDays(todayISO, -7);
  const totalsByProd = products.map((p) => ({
    product: p,
    qty: sales
      .filter((s) => s.productId === p.id && s.date >= weekAgo)
      .reduce((acc, s) => acc + s.qty, 0),
  }));
  const sorted = [...totalsByProd].sort((a, b) => b.qty - a.qty);
  const bestSellers = sorted.slice(0, 2);
  const slowMovers = sorted.slice(-2).reverse();

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-xl font-bold text-bakery-text">
            {t('dashboard.greeting', { name: user.name.split(' ')[0] })}
          </h1>
          <p className="text-xs text-bakery-muted">{todayISO}</p>
        </div>
        {urgentAlerts.length > 0 && (
          <button
            type="button"
            onClick={() => navigate('/alerts')}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-status-low border border-red-200"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{urgentAlerts.length} {t('nav.alerts')}</span>
          </button>
        )}
      </div>

      {/* Single calm Hero CTA */}
      {pendingRecs > 0 && (
        <button
          type="button"
          onClick={() => navigate('/reorder')}
          className="flex w-full items-center justify-between gap-3 rounded-2xl bg-golden px-4 py-3.5 text-left text-white shadow-card transition-transform active:scale-[0.99]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
              <ShoppingCart className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold">
                {pendingRecs} {t('nav.reorder')}
              </div>
              <div className="text-xs text-cream/90 truncate">
                {urgentAlerts[0] ? t(urgentAlerts[0].messageKey, urgentAlerts[0].messageParams) : t('reorder.subtitle')}
              </div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0" />
        </button>
      )}

      {/* Clean segmented toggle: Today vs Trends */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-cream-dark p-1">
        <button
          type="button"
          onClick={() => setView('today')}
          className={`min-h-[40px] rounded-xl text-xs font-bold transition-colors ${
            view === 'today' ? 'bg-white text-golden-dark shadow-sm' : 'text-bakery-muted'
          }`}
        >
          {t('dashboard.manager.bakingPlan')}
        </button>
        <button
          type="button"
          onClick={() => setView('trends')}
          className={`min-h-[40px] rounded-xl text-xs font-bold transition-colors ${
            view === 'trends' ? 'bg-white text-golden-dark shadow-sm' : 'text-bakery-muted'
          }`}
        >
          {t('dashboard.manager.forecastVsActual')}
        </button>
      </div>

      {view === 'today' ? (
        <>
          {/* Today's baking plan */}
          <div className="bakery-card">
            <div className="mb-2 flex items-center gap-2">
              <Croissant className="h-4 w-4 text-golden" />
              <h2 className="text-sm font-bold text-bakery-text">
                {t('dashboard.manager.bakingPlan')}
              </h2>
            </div>
            <div className="divide-y divide-bakery-border/60">
              {todayBakingPlan.map((plan) => {
                const prod = products.find((p) => p.id === plan.productId);
                if (!prod) return null;
                return (
                  <div key={plan.productId} className="flex items-center justify-between py-2">
                    <div>
                      <div className="text-sm font-semibold text-bakery-text">{prod.name}</div>
                      <div className="text-[11px] text-bakery-muted">
                        {t('dashboard.manager.batches', { count: plan.batches })}
                      </div>
                    </div>
                    <span className="rounded-lg bg-cream-dark px-2.5 py-1 text-xs font-bold text-golden-dark">
                      {plan.bakingPlan} {t('dashboard.manager.pcs')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ingredient stock list */}
          <div className="bakery-card">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-bold text-bakery-text">
                {t('dashboard.manager.ingredientStatus')}
              </h2>
              <button
                type="button"
                onClick={() => navigate('/forecast')}
                className="text-xs font-bold text-golden hover:underline min-h-[32px]"
              >
                {t('nav.forecast')} →
              </button>
            </div>
            <div className="divide-y divide-bakery-border/60">
              {ingredients.map((ing) => {
                const sum = ingredientForecasts[ing.id];
                return (
                  <div
                    key={ing.id}
                    onClick={() => navigate('/forecast')}
                    className="flex cursor-pointer items-center justify-between py-2"
                  >
                    <div>
                      <div className="text-sm font-semibold text-bakery-text">{ing.name}</div>
                      <div className="text-xs text-bakery-muted">
                        {ing.stock} {ing.unit}
                      </div>
                    </div>
                    <StatusBadge
                      status={
                        sum?.status === 'low'
                          ? 'low'
                          : sum?.projectedLowWithinLeadTime
                            ? 'projected_low'
                            : sum?.status || 'normal'
                      }
                      compact
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <>
          <ForecastVsActualChart
            data={backtest.days}
            title={`${t('dashboard.manager.forecastVsActual')} · ${backtest.wapeAccuracy}%`}
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="bakery-card">
              <div className="flex items-center gap-1.5 text-xs font-bold text-status-normal mb-2">
                <Flame className="h-4 w-4" />
                <span>{t('dashboard.manager.bestSellers')}</span>
              </div>
              <div className="space-y-1.5">
                {bestSellers.map((b) => (
                  <div key={b.product.id} className="text-xs">
                    <div className="font-semibold text-bakery-text">{b.product.name}</div>
                    <div className="text-bakery-muted">{b.qty} pcs</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bakery-card">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 mb-2">
                <TrendingDown className="h-4 w-4" />
                <span>{t('dashboard.manager.slowMovers')}</span>
              </div>
              <div className="space-y-1.5">
                {slowMovers.map((s) => (
                  <div key={s.product.id} className="text-xs">
                    <div className="font-semibold text-bakery-text">{s.product.name}</div>
                    <div className="text-bakery-muted">{s.qty} pcs</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StaffDashboard() {
  const user = useNStockStore((s) => s.currentUser)!;
  const products = useNStockStore((s) => s.products);
  const todayISO = useNStockStore((s) => s.todayISO);
  const { todayBakingPlan, alerts } = useForecastData();
  const { t } = useI18n();
  const navigate = useNavigate();

  const unreadAlerts = alerts.filter((a) => !a.read).length;

  return (
    <div className="space-y-4 p-4">
      <div>
        <h1 className="text-xl font-bold text-bakery-text">
          {t('dashboard.greeting', { name: user.name.split(' ')[0] })}
        </h1>
        <p className="text-xs text-bakery-muted">{todayISO}</p>
      </div>

      {/* 3 clean action buttons */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => navigate('/stock')}
          className="flex w-full items-center gap-3.5 rounded-2xl bg-golden p-4 text-left text-white shadow-card transition-transform active:scale-[0.99]"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
            <Package className="h-5 w-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-base font-bold">{t('dashboard.staff.recordStock')}</div>
            <div className="text-xs text-cream/90 truncate">{t('dashboard.staff.recordStockDesc')}</div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0" />
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/upload')}
            className="bakery-card flex flex-col items-start gap-2 text-left hover:border-golden"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream-dark text-golden">
              <Upload className="h-5 w-5" />
            </span>
            <div className="text-sm font-bold text-bakery-text leading-tight">
              {t('dashboard.staff.uploadSales')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/alerts')}
            className="bakery-card relative flex flex-col items-start gap-2 text-left hover:border-golden"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-status-low">
              <Bell className="h-5 w-5" />
            </span>
            {unreadAlerts > 0 && (
              <span className="absolute right-3 top-3 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-status-low px-1.5 text-[11px] font-bold text-white">
                {unreadAlerts}
              </span>
            )}
            <div className="text-sm font-bold text-bakery-text leading-tight">
              {t('dashboard.staff.viewAlerts')}
            </div>
          </button>
        </div>
      </div>

      {/* Today's baking plan (read-only) */}
      <div className="bakery-card">
        <div className="mb-2 flex items-center gap-2">
          <Croissant className="h-4 w-4 text-golden" />
          <h2 className="text-sm font-bold text-bakery-text">
            {t('dashboard.staff.bakingPlanReadOnly')}
          </h2>
        </div>
        <div className="divide-y divide-bakery-border/60">
          {todayBakingPlan.map((plan) => {
            const prod = products.find((p) => p.id === plan.productId);
            if (!prod) return null;
            return (
              <div key={plan.productId} className="flex items-center justify-between py-2">
                <span className="text-sm font-semibold text-bakery-text">{prod.name}</span>
                <span className="rounded-lg bg-cream-dark px-2.5 py-1 text-xs font-bold text-golden-dark">
                  {plan.bakingPlan} {t('dashboard.manager.pcs')}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
