import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Croissant,
  Eye,
  EyeOff,
  Languages,
  Lock,
  LogIn,
  ShieldAlert,
} from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useI18n } from '../i18n';
import { FormField } from '../components/FormField';

export function LoginPage() {
  const login = useNStockStore((s) => s.login);
  const currentUser = useNStockStore((s) => s.currentUser);
  const lockoutUntil = useNStockStore((s) => s.lockoutUntil);
  const { lang, toggleLang, t } = useI18n();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [userTouched, setUserTouched] = useState(false);
  const [pwTouched, setPwTouched] = useState(false);
  const [lockSeconds, setLockSeconds] = useState(0);

  useEffect(() => {
    if (currentUser) {
      navigate('/dashboard', { replace: true });
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    if (!lockoutUntil) {
      setLockSeconds(0);
      return;
    }
    const update = () => {
      const rem = Math.max(0, Math.ceil((lockoutUntil - Date.now()) / 1000));
      setLockSeconds(rem);
    };
    update();
    const id = window.setInterval(update, 500);
    return () => window.clearInterval(id);
  }, [lockoutUntil]);

  const userFieldError = userTouched && !username.trim() ? t('errors.required') : undefined;
  const pwFieldError = pwTouched && !password ? t('errors.required') : undefined;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setUserTouched(true);
    setPwTouched(true);
    setFormError(null);

    if (!username.trim() || !password) {
      setFormError(t('login.errors.emptyFields'));
      return;
    }

    setSubmitting(true);
    const res = await login(username, password);
    setSubmitting(false);

    if (res.ok) {
      navigate('/dashboard', { replace: true });
    } else if (res.errorKey) {
      setFormError(t(res.errorKey, res.params));
    }
  }

  function fillDemo(u: string, p: string) {
    setUsername(u);
    setPassword(p);
    setFormError(null);
    setUserTouched(false);
    setPwTouched(false);
  }

  return (
    <div className="flex min-h-[calc(100vh-44px)] flex-col justify-between p-5">
      <div>
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={toggleLang}
            className="flex h-10 min-h-[40px] items-center gap-1.5 rounded-xl border border-bakery-border bg-white px-3 text-xs font-bold text-bakery-text hover:bg-cream-dark"
          >
            <Languages className="h-4 w-4 text-golden" />
            <span>{lang === 'en' ? 'EN / Tagalog' : 'TL / English'}</span>
          </button>
        </div>

        {/* Brand header */}
        <div className="mt-4 flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-golden text-white shadow-card">
            <Croissant className="h-9 w-9" />
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-bakery-text">
            {t('login.title')}
          </h1>
          <p className="mt-1 max-w-[300px] text-sm text-bakery-muted">{t('login.subtitle')}</p>
        </div>

        {/* Form card */}
        <form onSubmit={handleSubmit} noValidate className="bakery-card mt-5 space-y-4">
          {lockSeconds > 0 && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-red-50 p-3 text-xs font-semibold text-status-low border border-red-200"
            >
              <Lock className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t('login.errors.lockedOut', { seconds: lockSeconds })}</span>
            </div>
          )}

          {formError && lockSeconds === 0 && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-red-50 p-3 text-xs font-semibold text-status-low border border-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <FormField
            label={t('login.username')}
            htmlFor="login-username"
            error={userFieldError}
            required
          >
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onBlur={() => setUserTouched(true)}
              placeholder={t('login.usernamePlaceholder')}
              className="input-base"
              disabled={submitting || lockSeconds > 0}
            />
          </FormField>

          <FormField
            label={t('login.password')}
            htmlFor="login-password"
            error={pwFieldError}
            required
          >
            <div className="relative">
              <input
                id="login-password"
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setPwTouched(true)}
                placeholder={t('login.passwordPlaceholder')}
                className="input-base pr-12"
                disabled={submitting || lockSeconds > 0}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? t('login.hidePassword') : t('login.showPassword')}
                className="absolute right-1.5 top-1/2 flex h-10 w-10 min-h-[40px] -translate-y-1/2 items-center justify-center rounded-lg text-bakery-muted hover:bg-cream"
              >
                {showPw ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </FormField>

          <button
            type="submit"
            disabled={submitting || lockSeconds > 0}
            className="btn-primary w-full"
          >
            <LogIn className="h-5 w-5" />
            <span>{submitting ? t('login.signingIn') : t('login.signIn')}</span>
          </button>
        </form>

        {/* Tap-to-fill demo chips */}
        <div className="mt-4 rounded-2xl border border-bakery-border/80 bg-white/80 p-3.5">
          <div className="text-xs font-bold text-bakery-muted mb-2">{t('login.demoAccounts')}</div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('admin', 'Admin@123')}
              className="flex min-h-[44px] flex-col items-center justify-center rounded-xl border border-golden/35 bg-cream px-2 py-1.5 text-center hover:bg-cream-dark"
            >
              <span className="text-xs font-bold text-golden-dark">admin</span>
              <span className="text-[10px] text-bakery-muted">Owner</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('manager', 'Manager@123')}
              className="flex min-h-[44px] flex-col items-center justify-center rounded-xl border border-golden/35 bg-cream px-2 py-1.5 text-center hover:bg-cream-dark"
            >
              <span className="text-xs font-bold text-golden-dark">manager</span>
              <span className="text-[10px] text-bakery-muted">Manager</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('staff', 'Staff@123')}
              className="flex min-h-[44px] flex-col items-center justify-center rounded-xl border border-golden/35 bg-cream px-2 py-1.5 text-center hover:bg-cream-dark"
            >
              <span className="text-xs font-bold text-golden-dark">staff</span>
              <span className="text-[10px] text-bakery-muted">Staff</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => fillDemo('carlo', 'Staff@123')}
            className="mt-2 flex w-full min-h-[34px] items-center justify-center gap-1.5 rounded-lg text-[11px] font-medium text-bakery-muted hover:bg-cream hover:text-bakery-text"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>carlo · {t('login.deactivatedChip')}</span>
          </button>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-bakery-muted">{t('app.decisionSupport')}</p>
    </div>
  );
}
