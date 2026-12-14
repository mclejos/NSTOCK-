import {
  CalendarPlus,
  Clock,
  Database,
  RotateCcw,
  ServerCrash,
  Timer,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useI18n } from '../i18n';

export function PrototypeToolsPanel() {
  const open = useNStockStore((s) => s.prototypePanelOpen);
  const setOpen = useNStockStore((s) => s.setPrototypePanelOpen);
  const controls = useNStockStore((s) => s.controls);
  const todayISO = useNStockStore((s) => s.todayISO);
  const currentUser = useNStockStore((s) => s.currentUser);
  const updateControl = useNStockStore((s) => s.updateControl);
  const jumpDatePlusOne = useNStockStore((s) => s.jumpDatePlusOne);
  const triggerSessionWarning = useNStockStore((s) => s.triggerSessionWarning);
  const resetDemoData = useNStockStore((s) => s.resetDemoData);
  const { t } = useI18n();

  const activeFlags =
    (controls.simulateOffline ? 1 : 0) +
    (controls.simulateServerError ? 1 : 0) +
    (controls.simulateTimeout ? 1 : 0) +
    (controls.slowNetwork ? 1 : 0) +
    (controls.forceInsufficientData ? 1 : 0);

  return (
    <>
      {/* Compact floating button tucked cleanly away from primary content */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-3 z-40 flex h-10 min-h-[40px] items-center gap-1.5 rounded-full bg-bakery-text/90 px-3 text-xs font-semibold text-cream shadow-elevated backdrop-blur transition-transform hover:scale-105 active:scale-95 sm:bottom-5 sm:right-5"
        aria-label={t('proto.button')}
      >
        <Wrench className="h-3.5 w-3.5 text-bakery-accent" />
        <span className="hidden sm:inline">{t('proto.button')}</span>
        <span className="sm:hidden">Demo</span>
        {activeFlags > 0 && (
          <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-status-low px-1 text-[10px] font-bold text-white">
            {activeFlags}
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[88vh] w-full max-w-[400px] overflow-y-auto rounded-2xl bg-white p-5 shadow-elevated border border-bakery-border">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-bakery-text">{t('proto.title')}</h3>
                <p className="text-xs text-bakery-muted">{t('proto.subtitle')}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 min-h-[36px] items-center justify-center rounded-full text-bakery-muted hover:bg-cream"
                aria-label={t('app.close')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {/* Toggle items */}
              {[
                {
                  key: 'simulateOffline' as const,
                  label: t('proto.offline'),
                  icon: WifiOff,
                  checked: controls.simulateOffline,
                },
                {
                  key: 'simulateServerError' as const,
                  label: t('proto.serverError'),
                  icon: ServerCrash,
                  checked: controls.simulateServerError,
                },
                {
                  key: 'simulateTimeout' as const,
                  label: t('proto.timeout'),
                  icon: Timer,
                  checked: controls.simulateTimeout,
                },
                {
                  key: 'slowNetwork' as const,
                  label: t('proto.slowNetwork'),
                  icon: Clock,
                  checked: controls.slowNetwork,
                },
                {
                  key: 'forceInsufficientData' as const,
                  label: t('proto.insufficientData'),
                  icon: Database,
                  checked: controls.forceInsufficientData,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <label
                    key={item.key}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition-colors ${
                      item.checked
                        ? 'border-golden bg-cream'
                        : 'border-bakery-border bg-white hover:bg-cream/40'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-sm font-medium text-bakery-text">
                      <Icon className="h-4 w-4 text-golden" />
                      {item.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => updateControl(item.key, e.target.checked)}
                      className="h-5 w-5 accent-golden"
                    />
                  </label>
                );
              })}

              {/* POS fail mode selector */}
              <div className="rounded-xl border border-bakery-border p-3">
                <div className="text-xs font-semibold text-bakery-muted mb-2">
                  {t('proto.posFailMode')}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['random', t('proto.posRandom')],
                      ['always_fail', t('proto.posFail')],
                      ['always_succeed', t('proto.posSucceed')],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateControl('posFailMode', val)}
                      className={`min-h-[36px] rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                        controls.posFailMode === val
                          ? 'bg-golden text-white'
                          : 'bg-cream-dark text-bakery-text'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action buttons */}
              <div className="rounded-xl bg-cream/70 p-3 border border-bakery-border/70">
                <div className="text-xs font-medium text-bakery-muted mb-2">
                  {t('proto.currentSimDate', { date: todayISO })}
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={jumpDatePlusOne}
                    className="btn-secondary w-full text-sm"
                  >
                    <CalendarPlus className="h-4 w-4 text-golden" />
                    <span>{t('proto.jumpDate')}</span>
                  </button>

                  {currentUser && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        triggerSessionWarning();
                      }}
                      className="btn-secondary w-full text-sm"
                    >
                      <Clock className="h-4 w-4 text-golden" />
                      <span>{t('proto.triggerSession')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={resetDemoData}
                    className="btn-danger w-full text-sm"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{t('proto.resetData')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
