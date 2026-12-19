import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import api from '../lib/api';
import { exportAssessmentCsv } from '../lib/dashboardUtils';
import { describeResult, TONE_CLASSES } from '../lib/freshness';
import useAuthStore from '../store/useAuthStore';
import useThemeStore from '../store/useThemeStore';
import useA11yStore from '../store/useA11yStore';
import AppShell from '../components/AppShell';
import FreshnessMark, { Shape } from '../components/FreshnessMark';

/* ─── helpers ───────────────────────────────────────────────────── */

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

function rankOf(item) {
  const state = describeResult(item.result, item.productType);
  return state.shape === 'circle' ? 'fresh' : state.shape === 'cross' ? 'spoiled' : state.shape === 'half' ? 'middle' : 'other';
}

/* ─── shared pieces ─────────────────────────────────────────────── */

function CheckRow({ item, className = '' }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = item.imageUrl && !imageFailed;
  return (
    <li className={`flex items-center gap-3 px-3 py-2.5 ${className}`}>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-mist">
        {showImage ? (
          <img src={item.imageUrl} alt="" className="h-full w-full object-cover" onError={() => setImageFailed(true)} />
        ) : (
          <Icon icon={item.productType === 'meat' ? 'lucide:beef' : 'lucide:apple'} className="h-7 w-7 text-muted" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-lg font-bold">{item.itemName || 'Unnamed item'}</p>
        <p className="text-sm text-muted">{formatDate(item.createdAt)}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <FreshnessMark result={item.result} productType={item.productType} />
        <span className="text-sm font-semibold text-muted">{item.score ?? 0} / 100</span>
      </div>
    </li>
  );
}

function CheckList({ items }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-paper">
      {items.map((item) => <CheckRow key={item.id} item={item} />)}
    </ul>
  );
}

function LoadingList({ rows = 3 }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-paper" aria-label="Loading checks">
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="flex items-center gap-4 px-4 py-3">
          <div className="h-14 w-14 animate-pulse rounded-lg bg-mist" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-32 animate-pulse rounded bg-mist" />
            <div className="h-3 w-20 animate-pulse rounded bg-mist" />
          </div>
        </li>
      ))}
    </ul>
  );
}

function EmptyChecks() {
  return (
    <div className="rounded-xl border-2 border-dashed border-line bg-paper px-5 py-8 text-center">
      <p className="text-lg font-bold">No checks yet</p>
      <p className="mt-1 text-muted">Your results will be listed here after your first photo.</p>
      <Link to="/assess" className="mt-4 inline-flex h-12 items-center gap-2 rounded-lg bg-mango px-5 font-bold text-mango-ink">
        <Icon icon="lucide:camera" className="h-5 w-5" />
        Check a product
      </Link>
    </div>
  );
}

function ErrorNote({ children }) {
  return <p role="alert" className="rounded-lg border-2 border-plum bg-plum-soft px-4 py-3 font-semibold text-plum">{children}</p>;
}

// Home shows this many slots. Until someone has GHOST_LIMIT checks, empty slots get a faded outline.
const RECENT_SLOTS = 8;
const GHOST_LIMIT = 20;

/* ─── Home ──────────────────────────────────────────────────────── */

function GhostRow({ index, total }) {
  // Faded outline of a check, in the same size as CheckRow. Later slots fade more.
  const opacity = Math.max(0.3, 1 - (index / Math.max(total, 1)) * 0.75);
  return (
    <li
      aria-hidden="true"
      style={{ opacity }}
      className={`flex items-center gap-3 rounded-xl border-2 border-dashed border-line px-3 py-2.5 ${index >= 5 ? 'hidden sm:flex' : ''}`}
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-line/50">
        <Icon icon={index % 3 === 2 ? 'lucide:beef' : 'lucide:apple'} className="h-6 w-6 text-line" />
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-3.5 w-3/5 max-w-[6rem] rounded-full bg-line" />
        <div className="h-3 w-2/5 max-w-[4rem] rounded-full bg-line/70" />
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <div className="h-7 w-20 rounded-md border-2 border-line" />
        <div className="h-3 w-12 rounded-full bg-line/70" />
      </div>
    </li>
  );
}

function HomeView({ user, assessments, loading, error }) {
  const recent = assessments.slice(0, RECENT_SLOTS);
  const ghosts = assessments.length < GHOST_LIMIT ? RECENT_SLOTS - recent.length : 0;
  const last = assessments[0];

  return (
    <div className="grid gap-5 lg:min-h-[min(calc(100dvh-10.5rem),760px)] lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[280px_minmax(0,1fr)_300px]">
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight">
          <span className="block text-lg font-normal text-muted">{greeting()},</span>
          {user?.name || 'there'}
        </h1>

        <Link
          to="/assess"
          className="group flex items-center gap-4 rounded-xl bg-[#1E5A43] p-4 text-white transition hover:brightness-110 lg:flex-1 lg:flex-col lg:items-start lg:justify-between lg:p-6"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-mango text-mango-ink lg:h-16 lg:w-16">
            <Icon icon="lucide:camera" className="h-6 w-6 lg:h-8 lg:w-8" />
          </span>
          <span className="flex flex-1 items-center gap-4 lg:w-full lg:flex-none lg:flex-col lg:items-start lg:gap-3">
            <span className="flex-1">
              <span className="block text-xl font-extrabold lg:text-2xl">Check a product</span>
              <span className="block text-white/85">Take a photo of fruit or meat before you buy it.</span>
            </span>
            <Icon icon="lucide:chevron-right" className="h-6 w-6 shrink-0 transition group-hover:translate-x-0.5 lg:hidden" />
            <span className="hidden h-11 items-center gap-1 rounded-lg bg-mango px-4 font-bold text-mango-ink lg:inline-flex">
              Open camera
              <Icon icon="lucide:chevron-right" className="h-5 w-5 transition group-hover:translate-x-0.5" />
            </span>
          </span>
        </Link>

        {last && (
          <p className="text-muted">
            Your last check was {last.itemName?.toLowerCase()} on {formatDate(last.createdAt)}.
          </p>
        )}
      </div>

      <section aria-labelledby="recent-heading" className="flex flex-col gap-2 lg:row-span-2 xl:row-span-1">
        <div className="flex items-baseline justify-between">
          <h2 id="recent-heading" className="text-xl font-bold">Recent checks</h2>
          {assessments.length > RECENT_SLOTS && (
            <Link to="/dashboard#history" className="font-semibold text-leaf underline underline-offset-4">
              See all {assessments.length}
            </Link>
          )}
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}
        {loading ? (
          <LoadingList />
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:flex-1 lg:auto-rows-fr xl:grid-cols-1 2xl:grid-cols-2">
            {recent.map((item) => (
              <CheckRow key={item.id} item={item} className="rounded-xl border border-line bg-paper" />
            ))}
            {Array.from({ length: ghosts }).map((_, i) => (
              <GhostRow key={`ghost-${i}`} index={i} total={ghosts} />
            ))}
          </ul>
        )}
      </section>

      <ResultsGuide className="lg:col-start-1 lg:row-start-2 xl:col-start-3 xl:row-start-1" />
    </div>
  );
}

/* ─── History ───────────────────────────────────────────────────── */

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'fresh', label: 'Fresh', shape: 'circle' },
  { key: 'middle', label: 'Overripe or less fresh', shape: 'half' },
  { key: 'spoiled', label: 'Spoiled', shape: 'cross' },
];

function HistoryView({ assessments, loading, error }) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const c = { all: assessments.length, fresh: 0, middle: 0, spoiled: 0 };
    assessments.forEach((a) => { const r = rankOf(a); if (c[r] !== undefined) c[r] += 1; });
    return c;
  }, [assessments]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assessments.filter((a) =>
      (filter === 'all' || rankOf(a) === filter) && (!q || String(a.itemName || '').toLowerCase().includes(q)));
  }, [assessments, filter, query]);

  const exportCsv = () => {
    const blob = new Blob([exportAssessmentCsv(shown)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'suri-history.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">History</h1>
          <p className="text-muted">
            {counts.all} {counts.all === 1 ? 'check' : 'checks'}: {counts.fresh} fresh, {counts.middle} overripe or less fresh, {counts.spoiled} spoiled.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={!shown.length}
          className="flex h-11 items-center gap-2 rounded-lg border-2 border-line bg-paper px-4 font-bold transition hover:border-ink disabled:opacity-50"
        >
          <Icon icon="lucide:download" className="h-5 w-5" />
          Download CSV
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`flex h-10 items-center gap-2 rounded-full border-2 px-4 font-semibold transition ${
              filter === f.key ? 'border-ink bg-ink text-paper' : 'border-line bg-paper text-ink hover:border-ink'
            }`}
          >
            {f.shape && <Shape shape={f.shape} className="h-3.5 w-3.5" />}
            {f.label}
            <span className={filter === f.key ? 'text-paper/75' : 'text-muted'}>{counts[f.key]}</span>
          </button>
        ))}
        <label className="ml-auto flex h-10 min-w-[12rem] flex-1 items-center gap-2 rounded-full border-2 border-line bg-paper px-4 sm:flex-none">
          <Icon icon="lucide:search" className="h-4 w-4 text-muted" />
          <span className="sr-only">Search by product</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by product"
            className="w-full bg-transparent outline-none"
          />
        </label>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}
      {loading ? (
        <LoadingList rows={5} />
      ) : !assessments.length ? (
        !error && <EmptyChecks />
      ) : shown.length ? (
        <CheckList items={shown} />
      ) : (
        <p className="rounded-xl border border-line bg-paper px-5 py-6 text-center text-muted">
          No checks match. Try another filter or search.
        </p>
      )}
    </div>
  );
}

/* ─── Profile ───────────────────────────────────────────────────── */

function Toggle({ label, description, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3">
      <span>
        <span className="block font-bold">{label}</span>
        <span className="block text-sm text-muted">{description}</span>
      </span>
      <span className="relative inline-flex shrink-0 items-center">
        <input type="checkbox" role="switch" checked={checked} onChange={onChange} className="peer sr-only" />
        <span className="h-8 w-14 rounded-full border-2 border-line bg-mist transition peer-checked:border-leaf peer-checked:bg-leaf peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-mango" />
        <span className="pointer-events-none absolute left-1 top-1 h-6 w-6 rounded-full bg-paper shadow transition peer-checked:translate-x-6" />
        <span className="ml-2 w-7 text-sm font-semibold text-muted">{checked ? 'On' : 'Off'}</span>
      </span>
    </label>
  );
}

const GUIDE = [
  { result: 'Fresh', type: 'fruit', range: 'Score 75 to 100', text: 'Looks and feels fresh. Good to buy.' },
  { result: 'Overripe', type: 'fruit', range: 'Score 40 to 74', text: 'Fruit past its best. Buy only if you will eat it soon.' },
  { result: 'Questionable', type: 'meat', range: 'Score 40 to 74', text: 'Meat showing early signs of age. Buy with caution, or choose another piece.' },
  { result: 'Spoiled', type: 'fruit', range: 'Score below 40', text: 'Clear signs of spoilage. Do not buy.' },
];

function ResultsGuide({ className = '' }) {
  return (
    <section aria-labelledby="guide-heading" className={`flex flex-col gap-2 ${className}`}>
      <h2 id="guide-heading" className="text-xl font-bold">What the results mean</h2>
      <ul className="flex-1 divide-y divide-line rounded-xl border border-line bg-paper">
        {GUIDE.map((g) => {
          const state = describeResult(g.result, g.type);
          const tone = TONE_CLASSES[state.tone];
          return (
            <li key={g.result} className="flex gap-3 px-4 py-3">
              <span className={`mt-0.5 ${tone.text}`}><Shape shape={state.shape} className="h-6 w-6" /></span>
              <span>
                <span className="block font-bold">{state.label}</span>
                <span className="block text-sm font-semibold text-muted">{g.range}</span>
                <span className="block text-muted">{g.text}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-muted">
        SURI judges only what a photo shows, plus your answers about touch and smell. It does not replace a food safety inspection.
      </p>
    </section>
  );
}

function ProfileView({ user, assessments, onLogout }) {
  const { mode, toggle: toggleTheme } = useThemeStore();
  const { largeText, toggleLargeText } = useA11yStore();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex items-center gap-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1E5A43] text-2xl font-extrabold text-white">
          {initials(user?.name) || <Icon icon="lucide:user-round" className="h-8 w-8" />}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-3xl font-extrabold tracking-tight">{user?.name || 'Your profile'}</h1>
          <p className="truncate text-muted">{user?.email}</p>
          <p className="text-sm text-muted">{assessments.length} {assessments.length === 1 ? 'check' : 'checks'} so far</p>
        </div>
      </header>

      <section aria-labelledby="display-heading" className="space-y-2">
        <h2 id="display-heading" className="text-xl font-bold">Display</h2>
        <div className="divide-y divide-line rounded-xl border border-line bg-paper">
          <Toggle
            label="Larger text"
            description="Makes all text and buttons bigger."
            checked={largeText}
            onChange={toggleLargeText}
          />
          <Toggle
            label="Dark mode"
            description="Light text on a dark background."
            checked={mode === 'dark'}
            onChange={toggleTheme}
          />
        </div>
      </section>

      <ResultsGuide />

      <button
        type="button"
        onClick={onLogout}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border-2 border-plum bg-paper font-bold text-plum transition hover:bg-plum-soft"
      >
        <Icon icon="lucide:log-out" className="h-5 w-5" />
        Sign out
      </button>
    </div>
  );
}

/* ═══ Page ═══════════════════════════════════════════════════════ */

export default function DashboardPage() {
  const { user, clearAuth } = useAuthStore();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const tab = hash === '#history' ? 'history' : hash === '#profile' ? 'profile' : 'home';

  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/assessments/history')
      .then((res) => setAssessments(res.data || []))
      .catch(() => setError('Your checks could not be loaded. Refresh the page to try again.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [tab]);

  const logout = () => {
    clearAuth();
    navigate('/login', { replace: true });
  };

  return (
    <AppShell activeTab={tab} onLogout={logout}>
      {tab === 'history' && <HistoryView assessments={assessments} loading={loading} error={error} />}
      {tab === 'profile' && <ProfileView user={user} assessments={assessments} onLogout={logout} />}
      {tab === 'home' && <HomeView user={user} assessments={assessments} loading={loading} error={error} />}
    </AppShell>
  );
}
