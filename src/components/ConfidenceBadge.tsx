import { ShieldAlert, ShieldCheck, ShieldHalf } from 'lucide-react';
import { ConfidenceLevel } from '../types';
import { useI18n } from '../i18n';

export function ConfidenceBadge({ level }: { level: ConfidenceLevel }) {
  const { t } = useI18n();
  const styles = {
    high: {
      cls: 'bg-green-50 text-status-normal border-green-200',
      Icon: ShieldCheck,
      label: t('confidence.high'),
    },
    medium: {
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
      Icon: ShieldHalf,
      label: t('confidence.medium'),
    },
    low: {
      cls: 'bg-red-50 text-status-low border-red-200',
      Icon: ShieldAlert,
      label: t('confidence.low'),
    },
  }[level];

  const Icon = styles.Icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles.cls}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{styles.label}</span>
    </span>
  );
}
