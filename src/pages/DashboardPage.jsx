import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import api from '../lib/api';
import { buildDashboardSummary } from '../lib/dashboardUtils';
import useAuthStore from '../store/useAuthStore';
import useThemeStore from '../store/useThemeStore';
import useA11yStore from '../store/useA11yStore';

/* ─── helpers ───────────────────────────────────────────────────── */

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/* ─── freshness badge ───────────────────────────────────────────── */
const BADGE = {
  Fresh:        { bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500', cls: 'cb-fresh',        label: 'Fresh'      },
  Questionable: { bg: 'bg-amber-100',   text: 'text-amber-700',   dot: 'bg-amber-500',   cls: 'cb-questionable', label: 'Less Fresh' },
  Overripe:     { bg: 'bg-orange-100',  text: 'text-orange-700',  dot: 'bg-orange-500',  cls: 'cb-overripe',     label: 'Less Fresh' },
  Spoiled:      { bg: 'bg-rose-100',    text: 'text-rose-700',    dot: 'bg-rose-500',    cls: 'cb-spoiled',      label: 'Spoiled'    },
};

function FreshnessBadge({ result }) {
  const b = BADGE[result] ?? { bg: 'bg-slate-100', text: 'text-slate-600', dot: 'bg-slate-400', cls: '', label: result ?? 'Unknown' };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${b.bg} ${b.text} ${b.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${b.dot}`} />
      {b.label}
    </span>
  );
}

/* ─── bottom nav item ───────────────────────────────────────────── */
function NavItem({ to, iconName, label, active }) {
  return (
    <Link
      to={to}
      className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-semibold uppercase tracking-wider transition-colors
        ${active
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300'
        }`}
    >
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors
        ${active ? 'bg-emerald-50 dark:bg-emerald-900/40' : ''}`}>
        <Icon icon={iconName} className="h-6 w-6" />
      </span>
      {label}
    </Link>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   DASHBOARD PAGE
═══════════════════════════════════════════════════════════════════ */
export default function DashboardPage() {
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const historyRef = useRef(null);

  /* active tab driven by URL hash */
  const hash = location.hash;
  const activeTab = hash === '#history' ? 'history' : hash === '#profile' ? 'profile' : 'home';

  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await api.get('/assessments/history');
        setAssessments(res.data || []);
      } catch {
        setError('Unable to load your assessment history right now.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  /* scroll to history section when hash changes */
  useEffect(() => {
    if (hash === '#history' && historyRef.current) {
      setTimeout(() => historyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
    if (hash === '#profile') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [hash]);

  const summary = useMemo(() => buildDashboardSummary(assessments), [assessments]);
  const needsCaution = summary.questionable + summary.overripe + summary.spoiled;
  const recent = assessments.slice(0, 5);
  const imageBase = window.location.origin;

  const handleLogout = () => {
    clearAuth();
    navigate('/login', { replace: true });
  };

  /* ── PROFILE VIEW ──────────────────────────────────────────────── */
  if (activeTab === 'profile') {
    return (
      <Shell activeTab="profile" user={user} onLogout={handleLogout}>
        <div className="mx-auto max-w-lg px-4 py-8">
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="flex h-28 w-28 items-center justify-center rounded-full bg-emerald-500 text-3xl font-black text-white shadow-lg">
              {getInitials(user?.name) || <Icon icon="lucide:user" className="h-12 w-12" />}
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{user?.name || 'User'}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email || ''}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <div className="flex flex-col items-center gap-1">
              <span className="text-2xl font-black text-emerald-600">{summary.total}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">Assessments</span>
            </div>
            <div className="flex flex-col items-center gap-1 border-x border-slate-100 dark:border-slate-700">
              <span className="text-2xl font-black text-emerald-600">{summary.fresh}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">Fresh Items</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-2xl font-black text-rose-500">{needsCaution}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">Needs Caution</span>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Account</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 py-2 dark:border-slate-700">
                <span className="text-sm text-slate-500 dark:text-slate-400">Name</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{user?.name || '—'}</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 py-2 dark:border-slate-700">
                <span className="text-sm text-slate-500 dark:text-slate-400">Email</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{user?.email || '—'}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-slate-500 dark:text-slate-400">Member since</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {user?.createdAt ? formatDate(user.createdAt) : 'Active member'}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 w-full rounded-2xl border border-rose-200 bg-rose-50 py-3.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-900/20 dark:text-rose-400 dark:hover:bg-rose-900/40"
          >
            Sign Out
          </button>
        </div>
      </Shell>
    );
  }

  /* ── HISTORY VIEW ──────────────────────────────────────────────── */
  if (activeTab === 'history') {
    return (
      <Shell activeTab="history" user={user} onLogout={handleLogout}>
        <div className="px-4 py-6 md:px-8">
          <h2 className="mb-5 text-2xl font-bold text-slate-900 dark:text-slate-100">Assessment History</h2>
          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-900/20 dark:text-rose-400">{error}</div>
          )}
          {loading ? (
            <HistorySkeleton />
          ) : assessments.length === 0 ? (
            <EmptyHistory />
          ) : (
            <div className="space-y-3">
              {assessments.map((item) => (
                <AssessmentRow key={item.id} item={item} imageBase={imageBase} />
              ))}
            </div>
          )}
        </div>
      </Shell>
    );
  }

  /* ── HOME VIEW ─────────────────────────────────────────────────── */
  return (
    <Shell activeTab="home" user={user} onLogout={handleLogout}>
      <div className="px-4 pb-10 pt-7 md:px-8 lg:px-10">

        {/* ── 1. WELCOME HEADER ─────────────────────────────────── */}
        <header className="mb-8 flex items-center justify-between gap-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              {getGreeting()},
            </p>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100 md:text-4xl">
              {user?.name || 'User'}
            </h1>
            <p className="mt-1.5 text-base text-slate-500 dark:text-slate-400">
              Here's your freshness overview.
            </p>
          </div>
          <Link to="/dashboard#profile" aria-label="Go to profile">
            <div className="flex h-14 w-14 flex-shrink-0 cursor-pointer items-center justify-center rounded-full bg-emerald-500 text-lg font-black text-white shadow-md ring-2 ring-emerald-200 transition hover:ring-emerald-400 dark:ring-emerald-700">
              {getInitials(user?.name) || <Icon icon="lucide:user" className="h-7 w-7" />}
            </div>
          </Link>
        </header>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-900/20 dark:text-rose-400">{error}</div>
        )}

        {/* ── 2. SUMMARY CARDS ──────────────────────────────────── */}
        <section className="mb-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

            {/* Assessments */}
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-900/30">
                <Icon icon="lucide:clipboard-list" className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Assessments</p>
              {loading ? (
                <div className="mt-2 h-10 w-16 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-700" />
              ) : (
                <p className="mt-2 text-4xl font-black text-slate-900 dark:text-slate-100">{summary.total}</p>
              )}
              <p className="mt-1.5 text-sm text-slate-400 dark:text-slate-500">Total performed</p>
            </div>

            {/* Fresh */}
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-900/30">
                <Icon icon="lucide:check-circle-2" className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Fresh</p>
              {loading ? (
                <div className="mt-2 h-10 w-16 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-700" />
              ) : (
                <p className="mt-2 text-4xl font-black text-emerald-600 dark:text-emerald-400">{summary.fresh}</p>
              )}
              <p className="mt-1.5 text-sm text-slate-400 dark:text-slate-500">Items classified</p>
            </div>

            {/* Needs Caution */}
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-900/30">
                <Icon icon="lucide:alert-triangle" className="h-6 w-6 text-rose-500 dark:text-rose-400" />
              </div>
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Needs Caution</p>
              {loading ? (
                <div className="mt-2 h-10 w-16 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-700" />
              ) : (
                <p className="mt-2 text-4xl font-black text-rose-500 dark:text-rose-400">{needsCaution}</p>
              )}
              <p className="mt-1.5 text-sm text-slate-400 dark:text-slate-500">Less Fresh / Spoiled</p>
            </div>
          </div>
        </section>

        {/* ── 3. START ASSESSMENT BANNER ────────────────────────── */}
        <section className="mb-8">
          <Link
            to="/assess"
            className="group relative block w-full overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 to-emerald-700 p-8 shadow-[0_8px_32px_rgba(16,185,129,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_44px_rgba(16,185,129,0.45)] md:p-10"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute -bottom-8 right-20 h-32 w-32 rounded-full bg-white/10" />

            <div className="relative flex items-center justify-between gap-6">
              <div className="flex-1">
                <p className="text-sm font-semibold uppercase tracking-widest text-emerald-100">
                  AI-Powered
                </p>
                <h2 className="mt-2 text-2xl font-black text-white md:text-3xl">
                  Start Freshness Assessment
                </h2>
                <p className="mt-2 text-base text-emerald-100">
                  Analyze fruit or meat in seconds.
                </p>
                <div className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-bold text-emerald-700 shadow-sm transition group-hover:bg-emerald-50">
                  <Icon icon="lucide:upload" className="h-4 w-4" />
                  Upload Image
                </div>
              </div>
              <div className="hidden flex-shrink-0 items-center justify-center sm:flex">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm transition group-hover:bg-white/30 md:h-24 md:w-24">
                  <Icon icon="lucide:microscope" className="h-10 w-10 text-white md:h-12 md:w-12" />
                </div>
              </div>
            </div>
          </Link>
        </section>

        {/* ── 4. FRESHNESS GUIDE ────────────────────────────────── */}
        <section className="mb-8">
          <h2 className="mb-5 text-xl font-bold text-slate-900 dark:text-slate-100">Freshness Guide</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

            {/* Fresh */}
            <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-6 shadow-sm dark:border-emerald-900/50 dark:from-emerald-900/20 dark:to-slate-800">
              <div className="mb-4 flex h-13 w-13 items-center justify-center rounded-xl bg-emerald-500 p-3 shadow-sm">
                <Icon icon="lucide:leaf" className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-lg font-bold text-emerald-800 dark:text-emerald-300">Fresh</h3>
              <p className="mt-2 text-sm leading-relaxed text-emerald-700 dark:text-emerald-400">
                Good visible freshness characteristics. Vibrant color, firm texture — safe to consume.
              </p>
              <div className="mt-4 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">Score: 75–100%</span>
              </div>
            </div>

            {/* Less Fresh */}
            <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-6 shadow-sm dark:border-amber-900/50 dark:from-amber-900/20 dark:to-slate-800">
              <div className="mb-4 flex h-13 w-13 items-center justify-center rounded-xl bg-amber-400 p-3 shadow-sm">
                <Icon icon="lucide:alert-circle" className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-lg font-bold text-amber-800 dark:text-amber-300">Less Fresh</h3>
              <p className="mt-2 text-sm leading-relaxed text-amber-700 dark:text-amber-400">
                Some signs of quality deterioration. Inspect closely; use soon or cook immediately.
              </p>
              <div className="mt-4 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="text-sm font-semibold text-amber-600 dark:text-amber-400">Score: 40–74%</span>
              </div>
            </div>

            {/* Spoiled */}
            <div className="rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-white p-6 shadow-sm dark:border-rose-900/50 dark:from-rose-900/20 dark:to-slate-800">
              <div className="mb-4 flex h-13 w-13 items-center justify-center rounded-xl bg-rose-500 p-3 shadow-sm">
                <Icon icon="lucide:ban" className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-lg font-bold text-rose-800 dark:text-rose-300">Spoiled</h3>
              <p className="mt-2 text-sm leading-relaxed text-rose-700 dark:text-rose-400">
                Significant signs of deterioration. Avoid consumption — discard or return immediately.
              </p>
              <div className="mt-4 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                <span className="text-sm font-semibold text-rose-600 dark:text-rose-400">Score: 0–39%</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 5. RECENT ASSESSMENTS ─────────────────────────────── */}
        <section ref={historyRef}>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Recent Assessments</h2>
            <Link
              to="/dashboard#history"
              className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600 transition hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              See All
              <Icon icon="lucide:arrow-right" className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <RecentSkeleton />
          ) : recent.length === 0 ? (
            <EmptyHistory />
          ) : (
            <div className="space-y-3">
              {recent.map((item) => (
                <AssessmentRow key={item.id} item={item} imageBase={imageBase} />
              ))}
            </div>
          )}
        </section>
      </div>
    </Shell>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SHELL — sticky top bar + scrollable content + fixed bottom nav
═══════════════════════════════════════════════════════════════════ */
function Shell({ children, activeTab, user, onLogout }) {
  const { mode, toggle: toggleTheme } = useThemeStore();
  const { colorBlind, toggleColorBlind } = useA11yStore();
  const isDark = mode === 'dark';

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7f4] dark:bg-slate-900">

      {/* ── Top bar ─────────────────────────────────────────────── */}
      <div className="sticky top-0 z-30 w-full border-b border-slate-100 bg-white/90 backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-900/90">
        <div className="mx-auto flex w-[92%] max-w-[1400px] items-center justify-between px-2 py-3">

          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 shadow-sm">
              <Icon icon="lucide:leaf" className="h-5 w-5 text-white" />
            </div>
            <div className="leading-tight">
              <span className="text-lg font-black tracking-tight text-slate-900 dark:text-slate-100">SURI</span>
              <span className="ml-1.5 hidden text-xs font-medium text-slate-400 dark:text-slate-500 lg:inline">
                AI Freshness Assessment
              </span>
            </div>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2">

            {/* Scan */}
            <Link
              to="/scan"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400 sm:flex"
            >
              <Icon icon="lucide:camera" className="h-3.5 w-3.5" />
              Scan
            </Link>

            {/* Compare */}
            <Link
              to="/compare"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400 sm:flex"
            >
              <Icon icon="lucide:git-compare" className="h-3.5 w-3.5" />
              Compare
            </Link>

            {/* Dark Mode toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border text-sm transition
                ${isDark
                  ? 'border-slate-600 bg-slate-700 text-amber-300 hover:bg-slate-600'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-400 hover:text-emerald-700'
                }`}
            >
              <Icon icon={isDark ? 'lucide:sun' : 'lucide:moon'} className="h-4 w-4" />
            </button>

            {/* Color Blind Mode toggle */}
            <button
              type="button"
              onClick={toggleColorBlind}
              aria-label={colorBlind ? 'Disable color blind mode' : 'Enable color blind mode'}
              title={colorBlind ? 'Color Blind Mode: On — Click to disable' : 'Enable Color Blind Mode (Deuteranopia-safe)'}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border text-sm transition
                ${colorBlind
                  ? 'border-blue-500 bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/40 dark:text-blue-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-blue-400 hover:text-blue-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
            >
              <Icon icon="lucide:eye" className="h-4 w-4" />
            </button>

            {/* Sign Out */}
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-500 shadow-sm transition hover:bg-rose-50 dark:border-rose-800 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-900/20"
            >
              <Icon icon="lucide:log-out" className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Scrollable content ──────────────────────────────────── */}
      <main className="mx-auto w-[92%] max-w-[1400px] flex-1 pb-28">
        {children}
      </main>

      {/* ── Bottom Navigation ───────────────────────────────────── */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-100 bg-white/95 backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-[1400px] items-stretch">
          <NavItem to="/dashboard"         iconName="lucide:home"       label="Home"    active={activeTab === 'home'} />
          <NavItem to="/assess"            iconName="lucide:microscope" label="Assess"  active={activeTab === 'assess'} />
          <NavItem to="/dashboard#history" iconName="lucide:history"    label="History" active={activeTab === 'history'} />
          <NavItem to="/dashboard#profile" iconName="lucide:user"       label="Profile" active={activeTab === 'profile'} />
        </div>
      </nav>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   ASSESSMENT ROW
═══════════════════════════════════════════════════════════════════ */
function AssessmentRow({ item, imageBase }) {
  const imgSrc = item.imageUrl ? `${imageBase}${item.imageUrl}` : null;

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:border-emerald-200 hover:shadow-md dark:border-slate-700 dark:bg-slate-800 dark:hover:border-emerald-700 md:gap-5 md:p-5">
      {/* Product image / icon placeholder */}
      <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-700 md:h-18 md:w-18">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={item.itemName}
            className="h-full w-full object-cover"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
        ) : (
          <Icon
            icon={item.productType === 'meat' ? 'lucide:beef' : 'lucide:apple'}
            className="h-8 w-8 text-slate-400 dark:text-slate-500"
          />
        )}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-slate-900 dark:text-slate-100">{item.itemName || 'Unnamed item'}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-xs capitalize text-slate-400 dark:text-slate-500">{item.productType || 'fruit'}</span>
          <span className="text-xs text-slate-300 dark:text-slate-600">·</span>
          <span className="text-xs text-slate-400 dark:text-slate-500">{formatDate(item.createdAt)}</span>
        </div>
      </div>

      {/* Badge + score */}
      <div className="flex flex-shrink-0 flex-col items-end gap-1.5">
        <FreshnessBadge result={item.result} />
        {item.score != null && (
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{item.score}%</span>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SKELETONS & EMPTY STATES
═══════════════════════════════════════════════════════════════════ */
function RecentSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
          <div className="h-16 w-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-700" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-36 animate-pulse rounded bg-slate-100 dark:bg-slate-700" />
            <div className="h-3 w-24 animate-pulse rounded bg-slate-100 dark:bg-slate-700" />
          </div>
          <div className="h-6 w-20 animate-pulse rounded-full bg-slate-100 dark:bg-slate-700" />
        </div>
      ))}
    </div>
  );
}

function HistorySkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
          <div className="h-16 w-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-700" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-44 animate-pulse rounded bg-slate-100 dark:bg-slate-700" />
            <div className="h-3 w-28 animate-pulse rounded bg-slate-100 dark:bg-slate-700" />
          </div>
          <div className="h-6 w-20 animate-pulse rounded-full bg-slate-100 dark:bg-slate-700" />
        </div>
      ))}
    </div>
  );
}

function EmptyHistory() {
  return (
    <div className="flex flex-col items-center justify-center gap-5 rounded-2xl border-2 border-dashed border-slate-200 bg-white py-16 text-center dark:border-slate-700 dark:bg-slate-800">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-700">
        <Icon icon="lucide:clipboard-x" className="h-10 w-10 text-slate-400 dark:text-slate-500" />
      </div>
      <div>
        <p className="text-lg font-semibold text-slate-700 dark:text-slate-300">No assessments yet</p>
        <p className="mt-1 text-sm text-slate-400 dark:text-slate-500">Start your first freshness check to see results here.</p>
      </div>
      <Link
        to="/assess"
        className="mt-1 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-600"
      >
        <Icon icon="lucide:microscope" className="h-4 w-4" />
        Run First Assessment
      </Link>
    </div>
  );
}
