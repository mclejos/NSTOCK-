import { FormEvent, useEffect, useState } from 'react';
import { Calendar, ChefHat, Croissant, Plus, Sliders, Trash2 } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useI18n } from '../i18n';
import { CalendarEvent, CalendarEventType } from '../types';
import { sanitizeText, validateNumberField } from '../lib/validation';
import { FormField } from '../components/FormField';
import { ConfirmDialog } from '../components/ConfirmDialog';

type SettingsTab = 'recipes' | 'events' | 'thresholds' | 'products';

export function SettingsPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<SettingsTab>('recipes');

  return (
    <div className="space-y-4 p-4">
      <h1 className="text-xl font-bold text-bakery-text">{t('settings.title')}</h1>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            ['recipes', t('settings.tabs.recipes'), ChefHat],
            ['events', t('settings.tabs.events'), Calendar],
            ['thresholds', t('settings.tabs.thresholds'), Sliders],
            ['products', t('settings.tabs.products'), Croissant],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors ${
              tab === key
                ? 'border-golden bg-golden text-white'
                : 'border-bakery-border bg-white text-bakery-text hover:bg-cream-dark'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {tab === 'recipes' && <RecipesTab />}
      {tab === 'events' && <EventsTab />}
      {tab === 'thresholds' && <ThresholdsTab />}
      {tab === 'products' && <ProductsTab />}
    </div>
  );
}

function RecipesTab() {
  const products = useNStockStore((s) => s.products);
  const ingredients = useNStockStore((s) => s.ingredients);
  const recipes = useNStockStore((s) => s.recipes);
  const updateRecipe = useNStockStore((s) => s.updateRecipe);
  const { t } = useI18n();

  const [productId, setProductId] = useState(products[0]?.id || '');
  const currentRecipe = recipes.find((r) => r.productId === productId);

  const [yieldStr, setYieldStr] = useState(String(currentRecipe?.yieldUnits || 12));
  const [qtys, setQtys] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const r = recipes.find((rec) => rec.productId === productId);
    setYieldStr(String(r?.yieldUnits || 12));
    const map: Record<string, string> = {};
    for (const ing of ingredients) {
      const it = r?.items.find((x) => x.ingredientId === ing.id);
      map[ing.id] = String(it ? it.qtyPerUnit : 0);
    }
    setQtys(map);
  }, [productId, recipes, ingredients]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    const yNum = Number(yieldStr);
    if (!yNum || yNum <= 0) return;
    const items = ingredients.map((ing) => ({
      ingredientId: ing.id,
      qtyPerUnit: Math.max(0, Number(qtys[ing.id] || 0)),
    }));
    setSaving(true);
    await updateRecipe(productId, yNum, items);
    setSaving(false);
  }

  return (
    <form onSubmit={handleSave} className="bakery-card space-y-3.5">
      <FormField label={t('settings.recipes.selectProduct')} htmlFor="rec-prod">
        <select
          id="rec-prod"
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className="input-base"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label={t('settings.recipes.yieldLabel')} htmlFor="rec-yield">
        <input
          id="rec-yield"
          type="number"
          min={1}
          value={yieldStr}
          onChange={(e) => setYieldStr(e.target.value)}
          className="input-base"
        />
      </FormField>

      <div className="space-y-2.5 pt-1">
        {ingredients.map((ing) => (
          <div key={ing.id} className="flex items-center justify-between gap-3">
            <label htmlFor={`rec-ing-${ing.id}`} className="text-sm font-semibold text-bakery-text">
              {ing.name}{' '}
              <span className="text-xs font-normal text-bakery-muted">
                ({t('settings.recipes.qtyPerUnit', { unit: ing.unit })})
              </span>
            </label>
            <input
              id={`rec-ing-${ing.id}`}
              type="number"
              step="0.001"
              min={0}
              value={qtys[ing.id] ?? '0'}
              onChange={(e) => setQtys((prev) => ({ ...prev, [ing.id]: e.target.value }))}
              className="input-base w-24 text-right"
            />
          </div>
        ))}
      </div>

      <button type="submit" disabled={saving} className="btn-primary w-full">
        {saving ? t('app.saving') : t('app.save')}
      </button>
    </form>
  );
}

function EventsTab() {
  const events = useNStockStore((s) => s.events);
  const todayISO = useNStockStore((s) => s.todayISO);
  const addCalendarEvent = useNStockStore((s) => s.addCalendarEvent);
  const deleteCalendarEvent = useNStockStore((s) => s.deleteCalendarEvent);
  const { t } = useI18n();

  const [date, setDate] = useState(todayISO);
  const [type, setType] = useState<CalendarEventType>('payday');
  const [label, setLabel] = useState('');
  const [labelErr, setLabelErr] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);

  const upcoming = [...events]
    .filter((e) => e.date >= todayISO)
    .sort((a, b) => (a.date > b.date ? 1 : -1))
    .slice(0, 14);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const clean = sanitizeText(label);
    if (!clean) {
      setLabelErr(t('errors.required'));
      return;
    }
    setLabelErr(undefined);
    setSaving(true);
    const ok = await addCalendarEvent({ date, type, label: clean });
    setSaving(false);
    if (ok) setLabel('');
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleAdd} noValidate className="bakery-card space-y-3">
        <h2 className="text-sm font-bold text-bakery-text">{t('settings.events.addEvent')}</h2>
        <div className="grid grid-cols-2 gap-2.5">
          <FormField label={t('settings.events.date')} htmlFor="evt-date" required>
            <input
              id="evt-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-base"
            />
          </FormField>
          <FormField label={t('settings.events.type')} htmlFor="evt-type" required>
            <select
              id="evt-type"
              value={type}
              onChange={(e) => setType(e.target.value as CalendarEventType)}
              className="input-base"
            >
              <option value="payday">{t('settings.events.types.payday')}</option>
              <option value="holiday">{t('settings.events.types.holiday')}</option>
              <option value="special">{t('settings.events.types.special')}</option>
            </select>
          </FormField>
        </div>

        <FormField label={t('settings.events.label')} htmlFor="evt-label" error={labelErr} required>
          <input
            id="evt-label"
            type="text"
            value={label}
            onChange={(e) => {
              setLabel(e.target.value);
              if (labelErr) setLabelErr(undefined);
            }}
            placeholder={t('settings.events.labelPlaceholder')}
            className="input-base"
          />
        </FormField>

        <button type="submit" disabled={saving} className="btn-primary w-full">
          <Plus className="h-4 w-4" />
          <span>{saving ? t('app.saving') : t('app.add')}</span>
        </button>
      </form>

      <div className="bakery-card divide-y divide-bakery-border/60">
        {upcoming.map((evt) => (
          <div key={evt.id} className="flex items-center justify-between py-2.5 gap-2">
            <div>
              <div className="text-sm font-semibold text-bakery-text">{evt.label}</div>
              <div className="text-xs text-bakery-muted">
                {evt.date} · {t(`settings.events.types.${evt.type}`)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDeleteTarget(evt)}
              aria-label={t('app.delete')}
              className="flex h-9 w-9 min-h-[36px] items-center justify-center rounded-lg text-bakery-muted hover:bg-red-50 hover:text-status-low"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {deleteTarget && (
        <ConfirmDialog
          open
          variant="danger"
          title={t('app.delete')}
          body={t('settings.events.deleteConfirm', { label: deleteTarget.label })}
          confirmLabel={t('app.delete')}
          onConfirm={async () => {
            await deleteCalendarEvent(deleteTarget.id);
            setDeleteTarget(null);
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

function ThresholdsTab() {
  const ingredients = useNStockStore((s) => s.ingredients);
  const updateIngredientThresholds = useNStockStore((s) => s.updateIngredientThresholds);
  const deleteIngredient = useNStockStore((s) => s.deleteIngredient);
  const { t } = useI18n();

  const [ingId, setIngId] = useState(ingredients[0]?.id || '');
  const selected = ingredients.find((i) => i.id === ingId) || ingredients[0];

  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [safety, setSafety] = useState('');
  const [lead, setLead] = useState('');
  const [pack, setPack] = useState('');
  const [err, setErr] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!selected) return;
    setMin(String(selected.min));
    setMax(String(selected.max));
    setSafety(String(selected.safetyStock));
    setLead(String(selected.leadTimeDays));
    setPack(String(selected.packSize));
    setErr(undefined);
  }, [selected?.id]);

  if (!selected) return null;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    const minN = Number(min);
    const maxN = Number(max);
    const safetyN = Number(safety);
    const leadN = Number(lead);
    const packN = Number(pack);

    if ([minN, maxN, safetyN, leadN, packN].some((v) => Number.isNaN(v) || v < 0)) {
      setErr(t('errors.noNegative'));
      return;
    }
    if (minN >= maxN) {
      setErr(t('errors.minLessMax'));
      return;
    }
    if (packN <= 0 || leadN <= 0) {
      setErr(t('errors.positive'));
      return;
    }
    setErr(undefined);
    setSaving(true);
    await updateIngredientThresholds(selected.id, {
      min: minN,
      max: maxN,
      safetyStock: safetyN,
      leadTimeDays: leadN,
      packSize: packN,
    });
    setSaving(false);
  }

  return (
    <form onSubmit={handleSave} className="bakery-card space-y-3.5">
      <FormField label={t('stock.count.selectIngredient')} htmlFor="thr-ing">
        <select
          id="thr-ing"
          value={selected.id}
          onChange={(e) => setIngId(e.target.value)}
          className="input-base"
        >
          {ingredients.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name} ({i.unit})
            </option>
          ))}
        </select>
      </FormField>

      {err && (
        <p role="alert" className="text-xs font-semibold text-status-low">
          {err}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <FormField label={`${t('settings.thresholds.min')} (${selected.unit})`}>
          <input type="number" step="any" value={min} onChange={(e) => setMin(e.target.value)} className="input-base" />
        </FormField>
        <FormField label={`${t('settings.thresholds.max')} (${selected.unit})`}>
          <input type="number" step="any" value={max} onChange={(e) => setMax(e.target.value)} className="input-base" />
        </FormField>
        <FormField label={`${t('settings.thresholds.safety')} (${selected.unit})`}>
          <input type="number" step="any" value={safety} onChange={(e) => setSafety(e.target.value)} className="input-base" />
        </FormField>
        <FormField label={t('settings.thresholds.leadTime')}>
          <input type="number" min={1} value={lead} onChange={(e) => setLead(e.target.value)} className="input-base" />
        </FormField>
      </div>

      <FormField label={`${t('settings.thresholds.packSize')} (${selected.unit} / ${selected.packLabel})`}>
        <input type="number" step="any" min={1} value={pack} onChange={(e) => setPack(e.target.value)} className="input-base" />
      </FormField>

      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving ? t('app.saving') : t('app.save')}
        </button>
        {ingredients.length > 1 && (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="btn-secondary px-3 text-status-low border-red-200 hover:bg-red-50"
            aria-label={t('settings.thresholds.deleteIngredient')}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        variant="danger"
        title={t('settings.thresholds.deleteIngredient')}
        body={t('settings.thresholds.deleteConfirm', { ingredient: selected.name })}
        confirmLabel={t('app.delete')}
        onConfirm={async () => {
          await deleteIngredient(selected.id);
          setConfirmDelete(false);
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </form>
  );
}

function ProductsTab() {
  const products = useNStockStore((s) => s.products);
  const addProduct = useNStockStore((s) => s.addProduct);
  const { t } = useI18n();

  const [name, setName] = useState('');
  const [batchSize, setBatchSize] = useState('12');
  const [price, setPrice] = useState('25');
  const [errors, setErrors] = useState<{ name?: string; batch?: string; price?: string }>({});
  const [saving, setSaving] = useState(false);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const cleanName = sanitizeText(name);
    const bChk = validateNumberField(batchSize, { required: true, allowZero: false, integerOnly: true, max: 500 });
    const pChk = validateNumberField(price, { required: true, allowZero: false, max: 5000 });

    const nextErr = {
      name: !cleanName ? t('errors.required') : undefined,
      batch: bChk.errorKey ? t(bChk.errorKey, bChk.params) : undefined,
      price: pChk.errorKey ? t(pChk.errorKey, pChk.params) : undefined,
    };
    setErrors(nextErr);
    if (nextErr.name || nextErr.batch || nextErr.price) return;

    setSaving(true);
    const ok = await addProduct({
      name: cleanName,
      batchSize: Number(batchSize),
      price: Number(price),
    });
    setSaving(false);
    if (ok) {
      setName('');
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleAdd} noValidate className="bakery-card space-y-3">
        <h2 className="text-sm font-bold text-bakery-text">{t('settings.products.addProduct')}</h2>
        <FormField label={t('settings.products.name')} error={errors.name} required>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Spanish Bread"
            className="input-base"
          />
        </FormField>
        <div className="grid grid-cols-2 gap-2.5">
          <FormField label={t('settings.products.batchSize')} error={errors.batch} required>
            <input
              type="number"
              min={1}
              value={batchSize}
              onChange={(e) => setBatchSize(e.target.value)}
              className="input-base"
            />
          </FormField>
          <FormField label={t('settings.products.price')} error={errors.price} required>
            <input
              type="number"
              min={1}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="input-base"
            />
          </FormField>
        </div>
        <button type="submit" disabled={saving} className="btn-primary w-full">
          <Plus className="h-4 w-4" />
          <span>{saving ? t('app.saving') : t('app.add')}</span>
        </button>
      </form>

      <div className="bakery-card divide-y divide-bakery-border/60">
        {products.map((p) => (
          <div key={p.id} className="flex items-center justify-between py-2.5 text-sm">
            <div>
              <div className="font-semibold text-bakery-text">{p.name}</div>
              <div className="text-xs text-bakery-muted">Batch: {p.batchSize} pcs</div>
            </div>
            <span className="font-bold text-golden-dark">₱{p.price}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
