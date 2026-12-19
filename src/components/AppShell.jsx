import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import api from '../lib/api';
import useAuthStore from '../store/useAuthStore';
import useThemeStore from '../store/useThemeStore';

const NAV = [
  { key: 'home', to: '/dashboard', icon: 'lucide:home', label: 'Home' },
  { key: 'assess', to: '/assess', icon: 'lucide:scan-line', label: 'Assess' },
  { key: 'history', to: '/dashboard#history', icon: 'lucide:history', label: 'History' },
  { key: 'profile', to: '/dashboard#profile', icon: 'lucide:user-round', label: 'Profile' },
];

function NavItem({ to, icon, label, active }) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={`relative flex flex-1 flex-col items-center gap-0.5 pb-2 pt-2.5 text-sm font-semibold transition-colors ${
        active ? 'text-leaf' : 'text-muted hover:text-ink'
      }`}
    >
      {/* The active tab gets a bar on top, so it is marked by more than colour. */}
      <span className={`absolute inset-x-6 top-0 h-[3px] rounded-b ${active ? 'bg-leaf' : 'bg-transparent'}`} />
      <Icon icon={icon} className="h-6 w-6" />
      {label}
    </Link>
  );
}

function BarButton({ onClick, label, pressed, children, to }) {
  const cls =
    'flex h-10 items-center gap-2 rounded-lg border border-line bg-paper px-3 text-sm font-semibold text-ink transition hover:border-ink';
  if (to) {
    return (
      <Link to={to} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={pressed} title={label} className={cls}>
      {children}
    </button>
  );
}

export default function AppShell({ children, activeTab, onLogout }) {
  const { mode, toggle: toggleTheme } = useThemeStore();
  const { clearAuth, user } = useAuthStore();
  const navigate = useNavigate();
  const isDark = mode === 'dark';

  // Pages that don't pass their own handler get the standard sign-out.
  const handleLogout =
    onLogout ??
    (() => {
      // Record the logout on the server side; the session clears either way.
      api.post('/auth/logout').catch(() => {});
      clearAuth();
      navigate('/login', { replace: true });
    });

  return (
    <div className="flex min-h-[100dvh] flex-col bg-mist text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-paper">
        <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-3 px-4 lg:px-8 py-2.5">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1E5A43] text-white">
              <Icon icon="lucide:leaf" className="h-5 w-5" />
            </span>
            <span className="text-xl font-extrabold tracking-tight">SURI</span>
          </Link>

          <div className="flex items-center gap-2">
            {user?.role === 'admin' && (
              <BarButton to="/admin">
                <Icon icon="lucide:shield-check" className="h-4 w-4" />
                <span className="hidden sm:inline">Admin</span>
              </BarButton>
            )}
            <BarButton to="/compare">
              <Icon icon="lucide:columns-2" className="h-4 w-4" />
              <span className="hidden sm:inline">Compare</span>
            </BarButton>
            <BarButton onClick={toggleTheme} label={isDark ? 'Use light mode' : 'Use dark mode'} pressed={isDark}>
              <Icon icon={isDark ? 'lucide:sun' : 'lucide:moon'} className="h-4 w-4" />
            </BarButton>
            <BarButton onClick={handleLogout} label="Sign out">
              <Icon icon="lucide:log-out" className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </BarButton>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-24 pt-4 lg:px-8">{children}</main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex max-w-[1400px]">
          {NAV.map((item) => (
            <NavItem key={item.key} {...item} active={activeTab === item.key} />
          ))}
        </div>
      </nav>
    </div>
  );
}
