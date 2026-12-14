import { FormEvent, useState } from 'react';
import { Plus, Shield, UserCheck, UserX } from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useI18n } from '../i18n';
import { Role, User } from '../types';
import { sanitizeText, validatePasswordStrength } from '../lib/validation';
import { FormField } from '../components/FormField';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function UsersPage() {
  const users = useNStockStore((s) => s.users);
  const currentUser = useNStockStore((s) => s.currentUser);
  const addUser = useNStockStore((s) => s.addUser);
  const updateUserRole = useNStockStore((s) => s.updateUserRole);
  const toggleUserActive = useNStockStore((s) => s.toggleUserActive);
  const { t } = useI18n();

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('staff');
  const [errors, setErrors] = useState<{ name?: string; username?: string; password?: string }>({});
  const [saving, setSaving] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const cleanName = sanitizeText(name);
    const cleanUser = sanitizeText(username).toLowerCase();
    const nextErr: typeof errors = {};

    if (!cleanName) nextErr.name = t('errors.required');
    if (!cleanUser) {
      nextErr.username = t('errors.required');
    } else if (users.some((u) => u.username.toLowerCase() === cleanUser)) {
      nextErr.username = t('errors.uniqueUsername');
    }
    if (!password) {
      nextErr.password = t('errors.required');
    } else if (!validatePasswordStrength(password)) {
      nextErr.password = t('errors.passwordStrength');
    }

    setErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    setSaving(true);
    const ok = await addUser({ name: cleanName, username: cleanUser, password, role });
    setSaving(false);
    if (ok) {
      setName('');
      setUsername('');
      setPassword('');
      setRole('staff');
      setShowAdd(false);
    }
  }

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-bakery-text">{t('users.title')}</h1>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="btn-primary px-3 py-2 text-xs"
        >
          <Plus className="h-4 w-4" />
          <span>{t('users.addUser')}</span>
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} noValidate className="bakery-card space-y-3">
          <FormField label={t('users.name')} htmlFor="u-name" error={errors.name} required>
            <input
              id="u-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-base"
              placeholder="e.g., Ana Cruz"
            />
          </FormField>

          <FormField label={t('users.username')} htmlFor="u-user" error={errors.username} required>
            <input
              id="u-user"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input-base"
              placeholder="e.g., anacruz"
            />
          </FormField>

          <FormField label={t('users.password')} htmlFor="u-pass" error={errors.password} required>
            <input
              id="u-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-base"
              placeholder="Strong@123"
            />
          </FormField>

          <FormField label={t('users.role')} htmlFor="u-role" required>
            <select
              id="u-role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="input-base"
            >
              <option value="staff">{t('roles.staff')}</option>
              <option value="manager">{t('roles.manager')}</option>
              <option value="admin">{t('roles.admin')}</option>
            </select>
          </FormField>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="btn-secondary flex-1 text-sm"
            >
              {t('app.cancel')}
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 text-sm">
              {saving ? t('app.saving') : t('app.save')}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {users.map((u) => {
          const isSelf = currentUser?.id === u.id;
          return (
            <div key={u.id} className="bakery-card space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-bakery-text">{u.name}</span>
                    {isSelf && (
                      <span className="rounded bg-cream-dark px-1.5 py-0.5 text-[10px] font-bold text-golden-dark">
                        YOU
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-bakery-muted">@{u.username}</div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    u.active
                      ? 'border-green-200 bg-green-50 text-status-normal'
                      : 'border-stone-300 bg-stone-100 text-stone-600'
                  }`}
                >
                  {u.active ? <UserCheck className="h-3.5 w-3.5" /> : <UserX className="h-3.5 w-3.5" />}
                  {u.active ? t('status.active') : t('status.inactive')}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex flex-1 items-center gap-1.5">
                  <Shield className="h-4 w-4 text-golden shrink-0" />
                  <select
                    aria-label={`Role for ${u.username}`}
                    value={u.role}
                    disabled={isSelf}
                    onChange={(e) => updateUserRole(u.id, e.target.value as Role)}
                    className="input-base min-h-[38px] py-1.5 text-xs"
                  >
                    <option value="staff">{t('roles.staff')}</option>
                    <option value="manager">{t('roles.manager')}</option>
                    <option value="admin">{t('roles.admin')}</option>
                  </select>
                </div>

                {u.active ? (
                  <button
                    type="button"
                    disabled={isSelf}
                    title={isSelf ? t('users.cannotDeactivateSelf') : undefined}
                    onClick={() => setDeactivateTarget(u)}
                    className="btn-secondary min-h-[38px] px-3 py-1.5 text-xs text-status-low border-red-200 hover:bg-red-50"
                  >
                    {t('users.deactivate')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleUserActive(u.id)}
                    className="btn-secondary min-h-[38px] px-3 py-1.5 text-xs text-status-normal border-green-200 hover:bg-green-50"
                  >
                    {t('users.reactivate')}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {deactivateTarget && (
        <ConfirmDialog
          open
          variant="danger"
          title={t('users.deactivateTitle')}
          body={t('users.deactivateBody', {
            name: deactivateTarget.name,
            username: deactivateTarget.username,
          })}
          confirmLabel={t('users.deactivate')}
          onConfirm={async () => {
            await toggleUserActive(deactivateTarget.id);
            setDeactivateTarget(null);
          }}
          onCancel={() => setDeactivateTarget(null)}
        />
      )}
    </div>
  );
}
