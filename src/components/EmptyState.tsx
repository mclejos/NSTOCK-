import { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, body, action }: EmptyStateProps) {
  return (
    <div className="bakery-card flex flex-col items-center justify-center py-8 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cream-dark text-golden">
        {icon}
      </span>
      <h3 className="mt-3 text-base font-bold text-bakery-text">{title}</h3>
      <p className="mt-1 max-w-[280px] text-sm text-bakery-muted">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
