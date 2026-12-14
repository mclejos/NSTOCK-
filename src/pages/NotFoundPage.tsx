import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useI18n } from '../i18n';

export function NotFoundPage() {
  const { t } = useI18n();
  const navigate = useNavigate();

  return (
    <div className="p-4">
      <div className="bakery-card flex flex-col items-center py-12 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cream-dark text-golden">
          <Compass className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-bakery-text">{t('errors.notFoundTitle')}</h1>
        <p className="mt-1.5 text-sm text-bakery-muted">{t('errors.notFoundBody')}</p>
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
