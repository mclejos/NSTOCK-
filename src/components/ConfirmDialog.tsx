import { ReactNode } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useI18n } from '../i18n';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger';
  loading?: boolean;
  children?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  variant = 'primary',
  loading = false,
  children,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useI18n();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-[390px] rounded-2xl bg-white p-5 shadow-elevated border border-bakery-border">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {variant === 'danger' && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-status-low">
                <AlertTriangle className="h-5 w-5" />
              </span>
            )}
            <h3 id="confirm-dialog-title" className="text-lg font-bold text-bakery-text">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t('app.close')}
            className="flex h-9 w-9 min-h-[36px] items-center justify-center rounded-full text-bakery-muted hover:bg-cream"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-bakery-muted">{body}</p>
        {children && <div className="mt-3">{children}</div>}

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="btn-secondary flex-1"
          >
            {cancelLabel || t('app.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`${variant === 'danger' ? 'btn-danger' : 'btn-primary'} flex-1`}
          >
            {loading ? t('app.saving') : confirmLabel || t('app.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
