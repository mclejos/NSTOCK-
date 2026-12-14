import { ReactNode } from 'react';

interface KpiCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: ReactNode;
  accent?: 'golden' | 'red' | 'green' | 'blue';
  onClick?: () => void;
}

export function KpiCard({ label, value, subtext, icon, accent = 'golden', onClick }: KpiCardProps) {
  const accentBg = {
    golden: 'bg-cream-dark text-golden',
    red: 'bg-red-50 text-status-low',
    green: 'bg-green-50 text-status-normal',
    blue: 'bg-blue-50 text-status-high',
  }[accent];

  const Comp = onClick ? 'button' : 'div';

  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`bakery-card flex flex-col justify-between gap-2 text-left ${
        onClick ? 'transition-transform hover:border-golden/50 active:scale-[0.98]' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-bakery-muted leading-tight">{label}</span>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${accentBg}`}>
          {icon}
        </span>
      </div>
      <div>
        <div className="text-2xl font-bold tracking-tight text-bakery-text">{value}</div>
        {subtext && <div className="mt-0.5 text-xs text-bakery-muted">{subtext}</div>}
      </div>
    </Comp>
  );
}
