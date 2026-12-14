import {
  AlertTriangle,
  ArrowUpCircle,
  CheckCircle2,
  Clock,
  Edit3,
  TrendingDown,
  XCircle,
} from 'lucide-react';
import { RecommendationStatus, StockStatus } from '../types';
import { useI18n } from '../i18n';

interface StatusBadgeProps {
  status: StockStatus | 'projected_low' | RecommendationStatus;
  compact?: boolean;
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const { t } = useI18n();

  const configs = {
    low: {
      bg: 'bg-red-50 text-status-low border-red-200',
      icon: AlertTriangle,
      label: t('status.low'),
    },
    normal: {
      bg: 'bg-green-50 text-status-normal border-green-200',
      icon: CheckCircle2,
      label: t('status.normal'),
    },
    high: {
      bg: 'bg-blue-50 text-status-high border-blue-200',
      icon: ArrowUpCircle,
      label: t('status.high'),
    },
    projected_low: {
      bg: 'bg-amber-50 text-amber-800 border-amber-300',
      icon: TrendingDown,
      label: t('status.projectedLow'),
    },
    pending: {
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: Clock,
      label: t('status.pending'),
    },
    approved: {
      bg: 'bg-green-50 text-status-normal border-green-200',
      icon: CheckCircle2,
      label: t('status.approved'),
    },
    edited: {
      bg: 'bg-blue-50 text-status-high border-blue-200',
      icon: Edit3,
      label: t('status.edited'),
    },
    dismissed: {
      bg: 'bg-stone-100 text-stone-600 border-stone-300',
      icon: XCircle,
      label: t('status.dismissed'),
    },
  };

  const cfg = configs[status];
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold ${cfg.bg} ${
        compact ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
