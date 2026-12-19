import { NavLink, useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import api from '../lib/api';
import useAuthStore from '../store/useAuthStore';
import useThemeStore from '../store/useThemeStore';

// The admin side has its own frame: a dark sidebar, a white work area and
// tables, so it never looks like the shopper app.
const NAV = [
  { to: '/admin', end: true, icon: 'lucide:layout-dashboard', label: 'Overview' },
  { to: '/admin/checks', icon: 'lucide:list-checks', label: 'Checks' },
  { to: '/admin/feedback', icon: 'lucide:message-square-warning', label: 'Feedback' },
  { to: '/admin/users', icon: 'lucide:users', label: 'Users' },
  { to: '/admin/audit', icon: 'lucide:scroll-text', label: 'Audit log' },
];

function navClass({ isActive }) {
  return `flex items-center gap-3 rounded-lg px-3 py-2.5 font-semibold transition ${
    isActive ? 'bg-white/10 text-white shadow-[inset_3px_0_0_rgb(var(--mango))]' : 'text-white/65 hover:bg-white/5 hover:text-white'
  }`;
}

function mobileNavClass({ isActive }) {
  return `flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold ${
    isActive ? 'bg-white/10 text-white' : 'text-white/65'
  }`;
}

export default function AdminShell({ title, description, actions, children }) {
  const { user, clearAuth } = useAuthStore();
  const { mode, toggle } = useThemeStore();
  const navigate = useNavigate();

  const signOut = async () => {
    // Record the logout on the server side; the session clears either way.
    api.post('/auth/logout').catch(() => {});
    clearAuth();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-[100dvh] bg-paper text-[15px] text-ink lg:flex">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-[100dvh] w-64 shrink-0 flex-col bg-[#14201A] px-4 py-5 text-white lg:flex">
        <div className="flex items-center gap-2.5 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-mango text-[#14201A]">
            <Icon icon="lucide:shield-check" className="h-5 w-5" />
          </span>
          <span className="text-lg font-extrabold">SURI</span>
          <span className="rounded bg-white/10 px-2 py-0.5 text-xs font-bold text-mango">Admin</span>
        </div>

        <nav aria-label="Admin" className="mt-8 flex flex-col gap-1">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
              <Icon icon={item.icon} className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-1 border-t border-white/10 pt-4">
          <NavLink to="/dashboard" className={navClass({ isActive: false })}>
            <Icon icon="lucide:shopping-basket" className="h-5 w-5" />
            Open shopper app
          </NavLink>
          <button type="button" onClick={toggle} className={`${navClass({ isActive: false })} w-full`}>
            <Icon icon={mode === 'dark' ? 'lucide:sun' : 'lucide:moon'} className="h-5 w-5" />
            {mode === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <button type="button" onClick={signOut} className={`${navClass({ isActive: false })} w-full`}>
            <Icon icon="lucide:log-out" className="h-5 w-5" />
            Sign out
          </button>
          <p className="truncate px-3 pt-3 text-sm text-white/50">{user?.email}</p>
        </div>
      </aside>

      {/* Top bar (phones and tablets) */}
      <div className="sticky top-0 z-20 bg-[#14201A] text-white lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-mango text-[#14201A]">
              <Icon icon="lucide:shield-check" className="h-4 w-4" />
            </span>
            <span className="font-extrabold">SURI</span>
            <span className="rounded bg-white/10 px-2 py-0.5 text-xs font-bold text-mango">Admin</span>
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={toggle} aria-label="Switch colour mode" className="rounded-md p-2 text-white/80">
              <Icon icon={mode === 'dark' ? 'lucide:sun' : 'lucide:moon'} className="h-5 w-5" />
            </button>
            <button type="button" onClick={signOut} aria-label="Sign out" className="rounded-md p-2 text-white/80">
              <Icon icon="lucide:log-out" className="h-5 w-5" />
            </button>
          </div>
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-2">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={mobileNavClass}>
              <Icon icon={item.icon} className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
          <NavLink to="/dashboard" className={mobileNavClass({ isActive: false })}>
            <Icon icon="lucide:shopping-basket" className="h-4 w-4" />
            Shopper app
          </NavLink>
        </nav>
      </div>

      <main className="min-w-0 flex-1 px-4 py-6 lg:px-10 lg:py-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
            {description && <p className="mt-1 text-muted">{description}</p>}
          </div>
          {actions}
        </header>
        {children}
      </main>
    </div>
  );
}
