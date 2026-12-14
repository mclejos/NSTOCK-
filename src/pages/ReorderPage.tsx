import { useState } from 'react';
import { Calendar, Check, Edit3, PackageCheck, X } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useForecastData } from '../hooks/useForecastData';
import { useI18n } from '../i18n';
import { Recommendation } from '../types';
import { formatShortDate } from '../lib/date';
import { sanitizeText, validateNumberField } from '../lib/validation';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { FormField } from '../components/FormField';

export function ReorderPage() {
  const ingredients = useNStockStore((s) => s.ingredients);
  const decideRecommendation = useNStockStore((s) => s.decideRecommendation);
  const { recommendations } = useForecastData();
  const { lang, t } = useI18n();

  const [filter, setFilter] = useState<'all' | 'pending' | 'decided'>('all');
  const [approveTarget, setApproveTarget] = useState<Recommendation | null>(null);
  const [editTarget, setEditTarget] = useState<Recommendation | null>(null);
  const [dismissTarget, setDismissTarget] = useState<Recommendation | null>(null);

  const [editQty, setEditQty] = useState('');
  const [editBuyBy, setEditBuyBy] = useState('');
  const [editQtyErr, setEditQtyErr] = useState<string | undefined>();
  const [editDateErr, setEditDateErr] = useState<string | undefined>();

  const [dismissReason, setDismissReason] = useState('');
  const [dismissErr, setDismissErr] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const getIng = (id: string) => ingredients.find((i) => i.id === id);

  const filtered = recommendations.filter((r) => {
    if (filter === 'pending') return r.status === 'pending';
    if (filter === 'decided') return r.status !== 'pending';
    return true;
  });

  async function handleConfirmApprove() {
    if (!approveTarget) return;
    setSaving(true);
    await decideRecommendation(approveTarget, 'approved');
    setSaving(false);
    setApproveTarget(null);
  }

  function openEdit(rec: Recommendation) {
    setEditTarget(rec);
    setEditQty(String(rec.editedQty ?? rec.qty));
    setEditBuyBy(rec.editedBuyBy ?? rec.buyBy);
    setEditQtyErr(undefined);
    setEditDateErr(undefined);
  }

  async function handleConfirmEdit() {
    if (!editTarget) return;
    const qtyCheck = validateNumberField(editQty, { required: true, allowZero: false, max: 5000 });
    const qErr = qtyCheck.errorKey ? t(qtyCheck.errorKey, qtyCheck.params) : undefined;
    const dErr = !editBuyBy ? t('errors.required') : undefined;
    setEditQtyErr(qErr);
    setEditDateErr(dErr);
    if (qErr || dErr) return;

    setSaving(true);
    const ok = await decideRecommendation(editTarget, 'edited', {
      qty: Number(editQty),
      buyBy: editBuyBy,
    });
    setSaving(false);
    if (ok) setEditTarget(null);
  }

  function openDismiss(rec: Recommendation) {
    setDismissTarget(rec);
    setDismissReason('');
    setDismissErr(undefined);
  }

  async function handleConfirmDismiss() {
    if (!dismissTarget) return;
    const clean = sanitizeText(dismissReason);
    if (!clean) {
      setDismissErr(t('errors.required'));
      return;
    }
    setSaving(true);
    const ok = await decideRecommendation(dismissTarget, 'dismissed', { dismissReason: clean });
    setSaving(false);
    if (ok) setDismissTarget(null);
  }

  return (
    <div className="space-y-3.5 p-4">
      <div>
        <h1 className="text-xl font-bold text-bakery-text">{t('reorder.title')}</h1>
        <p className="text-xs text-bakery-muted">{t('reorder.subtitle')}</p>
      </div>

      {/* Filter pills */}
      <div className="flex gap-1.5">
        {(
          [
            ['all', `${t('app.all')} (${recommendations.length})`],
            ['pending', `${t('status.pending')} (${recommendations.filter((r) => r.status === 'pending').length})`],
            ['decided', `${t('status.approved')}/${t('status.edited')}`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold transition-colors ${
              filter === key
                ? 'border-golden bg-golden text-white'
                : 'border-bakery-border bg-white text-bakery-text hover:bg-cream-dark'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<PackageCheck className="h-6 w-6" />}
          title={t('reorder.emptyTitle')}
          body={t('reorder.emptyBody')}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((rec) => {
            const ing = getIng(rec.ingredientId);
            if (!ing) return null;

            const displayQty = rec.editedQty ?? rec.qty;
            const displayPacks = Math.ceil(displayQty / ing.packSize);
            const displayBuyBy = rec.editedBuyBy ?? rec.buyBy;
            const estCost = Math.round(displayQty * ing.unitCost);

            return (
              <div key={rec.id} className="bakery-card space-y-3">
                {/* Clear primary info */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-bakery-muted">
                      {ing.name}
                    </div>
                    <div className="mt-0.5 text-lg font-bold text-bakery-text leading-tight">
                      {displayQty} {ing.unit}{' '}
                      <span className="text-sm font-medium text-bakery-muted">
                        ({displayPacks} {ing.packLabel}{displayPacks > 1 ? 's' : ''})
                      </span>
                    </div>
                  </div>
                  <StatusBadge status={rec.status} compact />
                </div>

                {/* Single clean metadata line */}
                <div className="flex items-center justify-between rounded-xl bg-cream/80 px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-bakery-text">
                    <Calendar className="h-3.5 w-3.5 text-golden" />
                    {t('reorder.buyBy')}: {formatShortDate(displayBuyBy, lang)}
                  </span>
                  <span className="font-bold text-golden-dark">~₱{estCost.toLocaleString()}</span>
                </div>

                {/* Top factor chips */}
                {rec.reasons.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {rec.reasons.map((f) => (
                      <span
                        key={f.key}
                        className="rounded-full bg-cream-dark px-2 py-0.5 text-[11px] font-semibold text-golden-dark"
                      >
                        {t(f.labelKey, { pct: f.percent })}
                      </span>
                    ))}
                  </div>
                )}

                {rec.status === 'dismissed' && rec.dismissReason && (
                  <p className="rounded-xl bg-stone-100 px-3 py-2 text-xs text-stone-700">
                    {t('reorder.dismissedReason', { reason: rec.dismissReason })}
                  </p>
                )}

                {/* Clear primary Approve + compact secondary Edit / Dismiss */}
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setApproveTarget(rec)}
                    className="btn-primary flex-1 py-2 text-sm"
                  >
                    <Check className="h-4 w-4" />
                    <span>{t('reorder.approve')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(rec)}
                    className="btn-secondary px-3 py-2 text-xs"
                    aria-label={t('reorder.edit')}
                  >
                    <Edit3 className="h-4 w-4" />
                    <span>{t('reorder.edit')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDismiss(rec)}
                    className="btn-secondary px-3 py-2 text-xs text-status-low border-red-200 hover:bg-red-50"
                    aria-label={t('reorder.dismiss')}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Approve Confirm Dialog */}
      {approveTarget && (() => {
        const ing = getIng(approveTarget.ingredientId)!;
        return (
          <ConfirmDialog
            open
            title={t('reorder.approveTitle')}
            body={t('reorder.approveBody', {
              qty: approveTarget.editedQty ?? approveTarget.qty,
              unit: ing.unit,
              packs: approveTarget.packs,
              packLabel: ing.packLabel,
              ingredient: ing.name,
              buyBy: formatShortDate(approveTarget.editedBuyBy ?? approveTarget.buyBy, lang),
            })}
            confirmLabel={t('reorder.approve')}
            loading={saving}
            onConfirm={handleConfirmApprove}
            onCancel={() => setApproveTarget(null)}
          />
        );
      })()}

      {/* Edit Dialog */}
      {editTarget && (() => {
        const ing = getIng(editTarget.ingredientId)!;
        return (
          <ConfirmDialog
            open
            title={`${t('reorder.editTitle')} — ${ing.name}`}
            body={`${ing.packSize} ${ing.unit} / ${ing.packLabel}`}
            confirmLabel={t('app.save')}
            loading={saving}
            onConfirm={handleConfirmEdit}
            onCancel={() => setEditTarget(null)}
          >
            <div className="space-y-3">
              <FormField
                label={t('reorder.editQtyLabel', { unit: ing.unit })}
                htmlFor="edit-reorder-qty"
                error={editQtyErr}
                required
              >
                <input
                  id="edit-reorder-qty"
                  type="number"
                  min={1}
                  step="any"
                  value={editQty}
                  onChange={(e) => setEditQty(e.target.value)}
                  className="input-base"
                />
              </FormField>
              <FormField
                label={t('reorder.editDateLabel')}
                htmlFor="edit-reorder-date"
                error={editDateErr}
                required
              >
                <input
                  id="edit-reorder-date"
                  type="date"
                  value={editBuyBy}
                  onChange={(e) => setEditBuyBy(e.target.value)}
                  className="input-base"
                />
              </FormField>
            </div>
          </ConfirmDialog>
        );
      })()}

      {/* Dismiss Dialog (reason required) */}
      {dismissTarget && (() => {
        const ing = getIng(dismissTarget.ingredientId)!;
        return (
          <ConfirmDialog
            open
            variant="danger"
            title={t('reorder.dismissTitle')}
            body={t('reorder.dismissBody', { ingredient: ing.name })}
            confirmLabel={t('reorder.dismiss')}
            loading={saving}
            onConfirm={handleConfirmDismiss}
            onCancel={() => setDismissTarget(null)}
          >
            <FormField
              label={t('reorder.dismissReasonLabel')}
              htmlFor="dismiss-reason"
              error={dismissErr}
              required
            >
              <textarea
                id="dismiss-reason"
                rows={2}
                value={dismissReason}
                onChange={(e) => {
                  setDismissReason(e.target.value);
                  if (dismissErr) setDismissErr(undefined);
                }}
                placeholder={t('reorder.dismissReasonPlaceholder')}
                className="input-base"
              />
            </FormField>
          </ConfirmDialog>
        );
      })()}
    </div>
  );
}
