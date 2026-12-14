import { ReactNode, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronRight,
  Croissant,
  FileBarChart2,
  Home,
  Languages,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  ScrollText,
  Settings,
  ShoppingCart,
  TrendingUp,
  Upload,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useForecastData } from '../hooks/useForecastData';
import { useI18n } from '../i18n';
import { OfflineBanner } from './OfflineBanner';
import { NotificationsDrawer } from './NotificationsDrawer';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const user = useNStockStore((s) => s.currentUser);
  const logout = useNStockStore((s) => s.logout);
  const setNotificationsOpen = useNStockStore((s) => s.setNotificationsOpen);
  const { alerts } = useForecastData();
  const { lang, toggleLang, t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  const unreadCount = alerts.filter((a) => !a.read).length;

  const isStaff = user?.role === 'staff';
  const isAdmin = user?.role === 'admin';

  const bottomTabs = isStaff
    ? [
        { to: '/dashboard', label: t('nav.dashboard'), icon: Home },
        { to: '/stock', label: t('nav.stock'), icon: Package },
        { to: '/upload', label: t('nav.upload'), icon: Upload },
        { to: '/alerts', label: t('nav.alerts'), icon: Bell, badge: unreadCount },
      ]
    : [
        { to: '/dashboard', label: t('nav.dashboard'), icon: Home },
        { to: '/forecast', label: t('nav.forecast'), icon: TrendingUp },
        { to: '/reorder', label: t('nav.reorder'), icon: ShoppingCart },
        { to: '/stock', label: t('nav.stock'), icon: Package },
      ];

  const opsLinks = [
    { to: '/upload', label: t('nav.upload'), icon: Upload },
    { to: '/alerts', label: t('nav.alerts'), icon: Bell, badge: unreadCount },
    { to: '/report', label: t('nav.report'), icon: FileBarChart2 },
    { to: '/settings', label: t('nav.settings'), icon: Settings },
  ];

  const ownerLinks = isAdmin
    ? [
        { to: '/retrain', label: t('nav.retrain'), icon: RefreshCw },
        { to: '/users', label: t('nav.users'), icon: Users },
        { to: '/audit', label: t('nav.audit'), icon: ScrollText },
      ]
    : [];

  const allMorePaths = [...opsLinks, ...ownerLinks].map((l) => l.to);

  return (
    <div className="min-h-screen w-full bg-[#EDE7DD] flex justify-center">
      {/* Centered mobile phone frame on desktop */}
      <div className="relative flex min-h-screen w-full max-w-[430px] flex-col bg-cream shadow-elevated sm:my-3 sm:min-h-[calc(100vh-24px)] sm:rounded-[28px] sm:border sm:border-bakery-border/80 sm:overflow-hidden">
        {/* Subtle prototype ribbon */}
        <div className="flex items-center justify-center gap-1.5 bg-bakery-text px-3 py-1 text-[11px] font-medium tracking-wide text-cream/90">
          <Croissant className="h-3 w-3 text-bakery-accent" />
          <span>{t('app.prototypeRibbon')}</span>
        </div>

        {/* Clean, airy Top Bar */}
        {user && (
          <header className="sticky top-0 z-30 border-b border-bakery-border/80 bg-white/95 backdrop-blur px-4 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="flex min-h-[40px] items-center gap-2.5 text-left min-w-0"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-golden text-white font-bold shadow-sm">
                  N
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold leading-tight text-bakery-text">
                    {t('app.name')}
                  </div>
                  <div className="truncate text-[11px] text-bakery-muted">
                    The Grove · {t(`roles.${user.role}`)}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1.5">
                {/* EN / TL pill */}
                <button
                  type="button"
                  onClick={toggleLang}
                  className="flex h-9 min-h-[36px] items-center gap-1 rounded-full border border-bakery-border bg-cream px-2.5 text-xs font-bold text-bakery-text hover:bg-cream-dark"
                  aria-label="Toggle language"
                >
                  <Languages className="h-3.5 w-3.5 text-golden" />
                  <span>{lang.toUpperCase()}</span>
                </button>

                {/* Notification bell */}
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(true)}
                  className="relative flex h-9 w-9 min-h-[36px] items-center justify-center rounded-full border border-bakery-border bg-white text-bakery-text hover:bg-cream"
                  aria-label={t('notifications.title')}
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-status-low px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Quick logout for staff (since staff has no More drawer) */}
                {isStaff && (
                  <button
                    type="button"
                    onClick={() => {
                      logout('manual');
                      navigate('/login');
                    }}
                    className="flex h-9 w-9 min-h-[36px] items-center justify-center rounded-full border border-bakery-border bg-white text-bakery-muted hover:bg-red-50 hover:text-status-low"
                    aria-label={t('app.logout')}
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </header>
        )}

        <OfflineBanner />

        {/* Main scrolling content */}
        <main className="flex-1 overflow-y-auto pb-24">{children}</main>

        {/* Bottom navigation */}
        {user && (
          <nav
            aria-label="Primary"
            className="sticky bottom-0 z-30 border-t border-bakery-border/80 bg-white/95 backdrop-blur px-1.5 py-1.5"
          >
            <div className={`grid ${isStaff ? 'grid-cols-4' : 'grid-cols-5'} gap-1`}>
              {bottomTabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <NavLink
                    key={tab.to}
                    to={tab.to}
                    className={({ isActive }) =>
                      `relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[11px] font-semibold transition-colors ${
                        isActive
                          ? 'bg-cream-dark text-golden-dark'
                          : 'text-bakery-muted hover:bg-cream/60'
                      }`
                    }
                  >
                    <Icon className="h-5 w-5" />
                    <span className="truncate">{tab.label}</span>
                    {tab.badge ? (
                      <span className="absolute right-2.5 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-status-low px-1 text-[10px] font-bold text-white">
                        {tab.badge}
                      </span>
                    ) : null}
                  </NavLink>
                );
              })}

              {!isStaff && (
                <button
                  type="button"
                  onClick={() => setMoreOpen(true)}
                  className={`relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[11px] font-semibold transition-colors ${
                    allMorePaths.includes(location.pathname)
                      ? 'bg-cream-dark text-golden-dark'
                      : 'text-bakery-muted hover:bg-cream/60'
                  }`}
                >
                  <Menu className="h-5 w-5" />
                  <span>{t('nav.more')}</span>
                  {unreadCount > 0 && (
                    <span className="absolute right-2.5 top-1.5 h-2 w-2 rounded-full bg-status-low" />
                  )}
                </button>
              )}
            </div>
          </nav>
        )}

        {/* Organized "More" Sheet for Manager & Admin */}
        {moreOpen && !isStaff && user && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/45"
            onClick={() => setMoreOpen(false)}
          >
            <div
              className="max-h-[82vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl bg-white p-5 shadow-elevated border-t border-bakery-border"
              onClick={(e) => e.stopPropagation()}
            >
              {/* User header */}
              <div className="flex items-center justify-between pb-3 border-b border-bakery-border/70">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-cream-dark text-golden">
                    <UserCircle2 className="h-6 w-6" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-bakery-text">{user.name}</div>
                    <div className="text-xs text-bakery-muted">
                      {t(`roles.${user.role}`)} · @{user.username}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  className="flex h-9 w-9 min-h-[36px] items-center justify-center rounded-full text-bakery-muted hover:bg-cream"
                  aria-label={t('app.close')}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Operations & Setup */}
              <div className="mt-4 space-y-1.5">
                {opsLinks.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname === item.to;
                  return (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        navigate(item.to);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                        active ? 'bg-cream-dark text-golden-dark' : 'text-bakery-text hover:bg-cream'
                      }`}
                    >
                      <Icon className="h-5 w-5 text-golden shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {'badge' in item && item.badge ? (
                        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-status-low px-1.5 text-[11px] font-bold text-white">
                          {item.badge}
                        </span>
                      ) : (
                        <ChevronRight className="h-4 w-4 text-bakery-muted" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Owner-only group */}
              {ownerLinks.length > 0 && (
                <div className="mt-4 pt-3 border-t border-bakery-border/70">
                  <div className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-bakery-muted">
                    {t('dashboard.admin.adminShortcuts')}
                  </div>
                  <div className="space-y-1.5">
                    {ownerLinks.map((item) => {
                      const Icon = item.icon;
                      const active = location.pathname === item.to;
                      return (
                        <button
                          key={item.to}
                          type="button"
                          onClick={() => {
                            setMoreOpen(false);
                            navigate(item.to);
                          }}
                          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                            active
                              ? 'bg-cream-dark text-golden-dark'
                              : 'text-bakery-text hover:bg-cream'
                          }`}
                        >
                          <Icon className="h-5 w-5 text-golden shrink-0" />
                          <span className="flex-1">{item.label}</span>
                          <ChevronRight className="h-4 w-4 text-bakery-muted" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sign out */}
              <div className="mt-4 pt-3 border-t border-bakery-border/70">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    logout('manual');
                    navigate('/login');
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-bold text-status-low hover:bg-red-100"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{t('app.logout')}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <NotificationsDrawer />
      </div>
    </div>
  );
}
