import { FormEvent, useState } from 'react';
import { ClipboardCheck, PackagePlus, Trash2 } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useI18n } from '../i18n';
import { LeftoverReason } from '../types';
import {
  calculateVariancePercent,
  isEggDecimalWarning,
  sanitizeText,
  validateNumberField,
} from '../lib/validation';
import { FormField } from '../components/FormField';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StatusBadge } from '../components/StatusBadge';
import { getStockStatus } from '../lib/forecast';

type StockTab = 'count' | 'leftovers' | 'deliveries';

export function StockPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<StockTab>('count');

  return (
    <div className="space-y-4 p-4">
      <h1 className="text-xl font-bold text-bakery-text">{t('stock.title')}</h1>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-cream-dark p-1">
        {(
          [
            ['count', t('stock.tabs.count'), ClipboardCheck],
            ['leftovers', t('stock.tabs.leftovers'), Trash2],
            ['deliveries', t('stock.tabs.deliveries'), PackagePlus],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-xs font-bold transition-colors ${
              tab === key
                ? 'bg-white text-golden-dark shadow-sm'
                : 'text-bakery-muted hover:text-bakery-text'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {tab === 'count' && <CountTab />}
      {tab === 'leftovers' && <LeftoversTab />}
      {tab === 'deliveries' && <DeliveriesTab />}
    </div>
  );
}

function CountTab() {
  const ingredients = useNStockStore((s) => s.ingredients);
  const updateStockCount = useNStockStore((s) => s.updateStockCount);
  const { t } = useI18n();

  const [ingId, setIngId] = useState(ingredients[0]?.id || '');
  const [countStr, setCountStr] = useState('');
  const [reason, setReason] = useState('');
  const [countErr, setCountErr] = useState<string | undefined>();
  const [reasonErr, setReasonErr] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [varianceOpen, setVarianceOpen] = useState(false);

  const selected = ingredients.find((i) => i.id === ingId) || ingredients[0];
  const parsedVal = Number(countStr);
  const showEggWarning =
    selected && countStr.trim() !== '' && !Number.isNaN(parsedVal) && isEggDecimalWarning(selected.unit, parsedVal);
  const variancePct =
    selected && countStr.trim() !== '' && !Number.isNaN(parsedVal)
      ? calculateVariancePercent(selected.stock, parsedVal)
      : 0;
  const differs = selected && countStr.trim() !== '' && !Number.isNaN(parsedVal) && parsedVal !== selected.stock;

  function validateCount() {
    const chk = validateNumberField(countStr, { required: true, max: 10000 });
    const err = chk.errorKey ? t(chk.errorKey, chk.params) : undefined;
    setCountErr(err);
    return !err;
  }

  async function doSave() {
    if (!selected) return;
    setSaving(true);
    const ok = await updateStockCount(selected.id, Number(countStr), sanitizeText(reason));
    setSaving(false);
    setVarianceOpen(false);
    if (ok) {
      setCountStr('');
      setReason('');
      setReasonErr(undefined);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    const validNum = validateCount();
    const cleanReason = sanitizeText(reason);

    if (differs && !cleanReason) {
      setReasonErr(t('errors.required'));
      return;
    }
    setReasonErr(undefined);
    if (!validNum) return;

    if (variancePct > 30) {
      setVarianceOpen(true);
      return;
    }

    await doSave();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} noValidate className="bakery-card space-y-4">
        <FormField label={t('stock.count.selectIngredient')} htmlFor="stock-ing" required>
          <select
            id="stock-ing"
            value={ingId}
            onChange={(e) => {
              setIngId(e.target.value);
              setCountErr(undefined);
            }}
            className="input-base"
          >
            {ingredients.map((ing) => (
              <option key={ing.id} value={ing.id}>
                {ing.name} ({ing.stock} {ing.unit})
              </option>
            ))}
          </select>
        </FormField>

        {selected && (
          <div className="flex items-center justify-between rounded-xl bg-cream/80 px-3.5 py-2.5 border border-bakery-border/70">
            <div>
              <div className="text-xs text-bakery-muted">{t('stock.count.systemStock')}</div>
              <div className="text-base font-bold text-bakery-text">
                {selected.stock} {selected.unit}
              </div>
            </div>
            <StatusBadge status={getStockStatus(selected)} />
          </div>
        )}

        <FormField
          label={t('stock.count.newCount', { unit: selected?.unit || '' })}
          htmlFor="stock-new-count"
          error={countErr}
          warning={showEggWarning ? t('stock.count.eggDecimalWarn') : undefined}
          required
        >
          <input
            id="stock-new-count"
            type="number"
            step="any"
            min={0}
            value={countStr}
            onChange={(e) => setCountStr(e.target.value)}
            onBlur={validateCount}
            placeholder={selected ? String(selected.stock) : '0'}
            className="input-base"
          />
        </FormField>

        <FormField
          label={t('stock.count.reason')}
          htmlFor="stock-reason"
          error={reasonErr}
          required={Boolean(differs)}
        >
          <input
            id="stock-reason"
            type="text"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (reasonErr) setReasonErr(undefined);
            }}
            placeholder={t('stock.count.reasonPlaceholder')}
            className="input-base"
          />
        </FormField>

        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? t('app.saving') : t('stock.count.submit')}
        </button>
      </form>

      {selected && (
        <ConfirmDialog
          open={varianceOpen}
          variant="danger"
          title={t('stock.count.varianceTitle', { pct: variancePct })}
          body={t('stock.count.varianceBody', {
            newVal: countStr,
            oldVal: selected.stock,
            unit: selected.unit,
          })}
          confirmLabel={t('app.confirm')}
          loading={saving}
          onConfirm={doSave}
          onCancel={() => setVarianceOpen(false)}
        />
      )}
    </div>
  );
}

function LeftoversTab() {
  const products = useNStockStore((s) => s.products);
  const leftovers = useNStockStore((s) => s.leftovers);
  const todayISO = useNStockStore((s) => s.todayISO);
  const recordLeftover = useNStockStore((s) => s.recordLeftover);
  const { t } = useI18n();

  const [productId, setProductId] = useState(products[0]?.id || '');
  const [qtyStr, setQtyStr] = useState('');
  const [date, setDate] = useState(todayISO);
  const [reason, setReason] = useState<LeftoverReason>('unsold');
  const [qtyErr, setQtyErr] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const chk = validateNumberField(qtyStr, {
      required: true,
      allowZero: false,
      integerOnly: true,
      max: 2000,
    });
    if (chk.errorKey) {
      setQtyErr(t(chk.errorKey, chk.params));
      return;
    }
    setQtyErr(undefined);
    setSaving(true);
    const ok = await recordLeftover(productId, Number(qtyStr), date, reason);
    setSaving(false);
    if (ok) setQtyStr('');
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} noValidate className="bakery-card space-y-3.5">
        <FormField label={t('stock.leftovers.product')} htmlFor="lo-prod" required>
          <select
            id="lo-prod"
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

        <div className="grid grid-cols-2 gap-3">
          <FormField
            label={t('stock.leftovers.qty')}
            htmlFor="lo-qty"
            error={qtyErr}
            required
          >
            <input
              id="lo-qty"
              type="number"
              min={1}
              step={1}
              value={qtyStr}
              onChange={(e) => {
                setQtyStr(e.target.value);
                if (qtyErr) setQtyErr(undefined);
              }}
              placeholder="e.g. 6"
              className="input-base"
            />
          </FormField>
          <FormField label={t('stock.leftovers.date')} htmlFor="lo-date" required>
            <input
              id="lo-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-base"
            />
          </FormField>
        </div>

        <FormField label={t('stock.leftovers.reason')} htmlFor="lo-reason" required>
          <select
            id="lo-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value as LeftoverReason)}
            className="input-base"
          >
            {(['unsold', 'burnt', 'expired', 'dropped'] as const).map((r) => (
              <option key={r} value={r}>
                {t(`stock.leftovers.reasons.${r}`)}
              </option>
            ))}
          </select>
        </FormField>

        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? t('app.saving') : t('stock.leftovers.submit')}
        </button>
      </form>

      {/* Recent leftovers */}
      <div className="bakery-card">
        <h3 className="mb-2 text-sm font-bold text-bakery-text">
          {t('stock.leftovers.recentTitle')}
        </h3>
        <div className="divide-y divide-bakery-border/60">
          {leftovers.slice(0, 8).map((l) => {
            const prod = products.find((p) => p.id === l.productId);
            return (
              <div key={l.id} className="flex items-center justify-between py-2 text-xs">
                <div>
                  <span className="font-semibold text-bakery-text">{prod?.name || l.productId}</span>
                  <span className="ml-1.5 text-bakery-muted">
                    · {t(`stock.leftovers.reasons.${l.reason}`)}
                  </span>
                </div>
                <div className="text-right">
                  <div className="font-bold text-bakery-text">{l.qty} pcs</div>
                  <div className="text-[11px] text-bakery-muted">{l.date}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function DeliveriesTab() {
  const ingredients = useNStockStore((s) => s.ingredients);
  const deliveries = useNStockStore((s) => s.deliveries);
  const todayISO = useNStockStore((s) => s.todayISO);
  const recordDelivery = useNStockStore((s) => s.recordDelivery);
  const { t } = useI18n();

  const [ingId, setIngId] = useState(ingredients[0]?.id || '');
  const [qtyStr, setQtyStr] = useState('');
  const [date, setDate] = useState(todayISO);
  const [supplier, setSupplier] = useState('');
  const [qtyErr, setQtyErr] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const selected = ingredients.find((i) => i.id === ingId) || ingredients[0];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const chk = validateNumberField(qtyStr, { required: true, allowZero: false, max: 10000 });
    if (chk.errorKey) {
      setQtyErr(t(chk.errorKey, chk.params));
      return;
    }
    setQtyErr(undefined);
    setSaving(true);
    const ok = await recordDelivery(ingId, Number(qtyStr), date, sanitizeText(supplier));
    setSaving(false);
    if (ok) {
      setQtyStr('');
      setSupplier('');
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} noValidate className="bakery-card space-y-3.5">
        <FormField label={t('stock.deliveries.ingredient')} htmlFor="del-ing" required>
          <select
            id="del-ing"
            value={ingId}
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

        <div className="grid grid-cols-2 gap-3">
          <FormField
            label={t('stock.deliveries.qty', { unit: selected?.unit || '' })}
            htmlFor="del-qty"
            error={qtyErr}
            required
          >
            <input
              id="del-qty"
              type="number"
              step="any"
              min={1}
              value={qtyStr}
              onChange={(e) => {
                setQtyStr(e.target.value);
                if (qtyErr) setQtyErr(undefined);
              }}
              placeholder="e.g. 25"
              className="input-base"
            />
          </FormField>

          <FormField label={t('stock.deliveries.date')} htmlFor="del-date" required>
            <input
              id="del-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-base"
            />
          </FormField>
        </div>

        <FormField label={t('stock.deliveries.supplier')} htmlFor="del-sup">
          <input
            id="del-sup"
            type="text"
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            placeholder={t('stock.deliveries.supplierPlaceholder')}
            className="input-base"
          />
        </FormField>

        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? t('app.saving') : t('stock.deliveries.submit')}
        </button>
      </form>

      <div className="bakery-card">
        <h3 className="mb-2 text-sm font-bold text-bakery-text">
          {t('stock.deliveries.recentTitle')}
        </h3>
        <div className="divide-y divide-bakery-border/60">
          {deliveries.slice(0, 8).map((d) => {
            const ing = ingredients.find((i) => i.id === d.ingredientId);
            return (
              <div key={d.id} className="flex items-center justify-between py-2 text-xs">
                <div>
                  <div className="font-semibold text-bakery-text">{ing?.name || d.ingredientId}</div>
                  {d.supplier && <div className="text-bakery-muted">{d.supplier}</div>}
                </div>
                <div className="text-right">
                  <div className="font-bold text-status-normal">
                    +{d.qty} {ing?.unit || ''}
                  </div>
                  <div className="text-[11px] text-bakery-muted">{d.date}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
