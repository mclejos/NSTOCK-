import { ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Role } from '../types';
import { useNStockStore } from '../store/useNStockStore';
import { useI18n } from '../i18n';

interface RoleGuardProps {
  allowed: Role[];
  children: ReactNode;
}

export function RoleGuard({ allowed, children }: RoleGuardProps) {
  const user = useNStockStore((s) => s.currentUser);
  const { t } = useI18n();
  const navigate = useNavigate();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowed.includes(user.role)) {
    return (
      <div className="p-4">
        <div className="bakery-card flex flex-col items-center py-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-status-low">
            <Lock className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-bakery-text">
            {t('errors.noPermissionTitle')}
          </h2>
          <p className="mt-1.5 text-sm text-bakery-muted">
            {t('errors.noPermissionBody', { role: t(`roles.${user.role}`) })}
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="btn-primary mt-5"
          >
            {t('errors.goHome')}
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
