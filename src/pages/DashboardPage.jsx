import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { buildDashboardSummary, exportAssessmentCsv } from '../lib/dashboardUtils';
import useAuthStore from '../store/useAuthStore';
import PersonalStats from '../components/PersonalStats';
import ThemeToggle from '../components/ThemeToggle';
import ColorBlindToggle from '../components/ColorBlindToggle';

const statusClasses = {
  Fresh:        'bg-emerald-100 text-emerald-700 cb-fresh',
  Questionable: 'bg-amber-100 text-amber-700 cb-questionable',
  Spoiled:      'bg-rose-100 text-rose-700 cb-spoiled',
  Overripe:     'bg-orange-100 text-orange-700 cb-overripe',
};

export default function DashboardPage() {
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    clearAuth();
    navigate('/login', { replace: true });
  };
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    async function loadAssessments() {
      try {
        setLoading(true);
        const response = await api.get('/assessments/history');
        setAssessments(response.data || []);
        setError('');
      } catch (loadError) {
        console.error(loadError);
        setError('Unable to load assessment history right now.');
      } finally {
        setLoading(false);
      }
    }

    loadAssessments();
  }, []);

  const summary = useMemo(() => buildDashboardSummary(assessments), [assessments]);

  const filteredAssessments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return assessments.filter((item) => {
      const matchesSearch = !query || `${item.itemName || ''} ${item.productType || ''}`.toLowerCase().includes(query);
      const matchesType = productFilter === 'all' || item.productType === productFilter;
      const matchesStatus = statusFilter === 'all' || String(item.result || '').toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [assessments, productFilter, search, statusFilter]);

  const stats = [
    { label: 'Total assessments', value: summary.total },
    { label: 'Fresh items', value: `${Math.round((summary.fresh / Math.max(summary.total, 1)) * 100)}%` },
    { label: 'Average score', value: `${summary.averageScore}%` },
    { label: 'High risk', value: summary.highRisk },
  ];

  const insights = [
    `${summary.topProductType.name} is the most common category in your recent checks.`,
    `${summary.questionable} assessments need a closer review before purchase.`,
    `${summary.spoiled + summary.overripe} items were flagged as spoiled or overripe and should be avoided or used with caution.`,
  ];

  const productBreakdown = useMemo(() => {
    const counts = assessments.reduce((acc, item) => {
      const key = item.productType || 'Other';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const total = Math.max(Object.values(counts).reduce((sum, count) => sum + count, 0), 1);

    return Object.entries(counts).map(([label, count]) => ({
      label,
      count,
      pct: Math.round((count / total) * 100),
    }));
  }, [assessments]);

  const handleExportCsv = () => {
    const csv = exportAssessmentCsv(filteredAssessments.length ? filteredAssessments : assessments);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'suri-assessment-history.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const floatingItems = [
    { icon: '🍊', style: { top: '4%',  left: '2%',  fontSize: '2.8rem', transform: 'rotate(-14deg)', opacity: 0.55 } },
    { icon: '🍋', style: { top: '12%', right: '3%', fontSize: '2.4rem', transform: 'rotate(10deg)',  opacity: 0.5  } },
    { icon: '🥩', style: { top: '28%', left: '1%',  fontSize: '2.6rem', transform: 'rotate(6deg)',   opacity: 0.5  } },
    { icon: '🍇', style: { top: '38%', right: '2%', fontSize: '2.5rem', transform: 'rotate(-8deg)',  opacity: 0.55 } },
    { icon: '🍎', style: { top: '55%', left: '3%',  fontSize: '2.7rem', transform: 'rotate(12deg)',  opacity: 0.5  } },
    { icon: '🥦', style: { top: '65%', right: '1%', fontSize: '2.3rem', transform: 'rotate(-10deg)', opacity: 0.45 } },
    { icon: '🍖', style: { top: '75%', left: '2%',  fontSize: '2.6rem', transform: 'rotate(-6deg)',  opacity: 0.5  } },
    { icon: '🍓', style: { top: '82%', right: '3%', fontSize: '2.4rem', transform: 'rotate(14deg)',  opacity: 0.55 } },
    { icon: '🥭', style: { top: '8%',  left: '48%', fontSize: '2rem',   transform: 'rotate(-5deg)',  opacity: 0.3  } },
    { icon: '🍑', style: { top: '90%', left: '45%', fontSize: '2rem',   transform: 'rotate(8deg)',   opacity: 0.3  } },
    { icon: '🥩', style: { top: '20%', left: '90%', fontSize: '2.2rem', transform: 'rotate(-12deg)', opacity: 0.4  } },
    { icon: '🍌', style: { top: '50%', left: '94%', fontSize: '2.3rem', transform: 'rotate(10deg)',  opacity: 0.4  } },
    { icon: '🍍', style: { top: '70%', left: '91%', fontSize: '2.4rem', transform: 'rotate(-8deg)',  opacity: 0.45 } },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#edf4ee] px-6 py-10">
      {/* Decorative circles */}
      <div className="pointer-events-none absolute -left-28 top-10 h-[380px] w-[380px] rounded-full border border-[#d2dfcd] bg-[#dfe9d9]/70" />
      <div className="pointer-events-none absolute -right-20 top-0 h-[260px] w-[260px] rounded-full border border-[#d2dfcd] bg-[#dfe9d9]/70" />
      <div className="pointer-events-none absolute bottom-[-80px] left-[40%] h-[220px] w-[220px] rounded-full border border-[#d2dfcd] bg-[#dfe9d9]/60" />
      <div className="pointer-events-none absolute bottom-20 right-[-60px] h-[300px] w-[300px] rounded-full border border-[#d2dfcd] bg-[#dfe9d9]/60" />

      {/* Floating food items */}
      {floatingItems.map((item, i) => (
        <div
          key={i}
          className="pointer-events-none absolute select-none"
          style={item.style}
          aria-hidden="true"
        >
          {item.icon}
        </div>
      ))}

      <div className="relative z-10 mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-emerald-600">Dashboard</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">Welcome back, {user?.name || 'User'}</h1>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <ColorBlindToggle />
            <Link to="/compare" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700">
              Compare
            </Link>
            <button type="button" onClick={handleExportCsv} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700">
              Export CSV
            </button>
            <Link to="/assess" className="btn-primary">
              New assessment
            </Link>
            <Link to="/scan" className="btn-primary">
              Scan product
            </Link>
            <button type="button" onClick={handleLogout} className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-medium text-rose-600 transition hover:border-rose-400 hover:bg-rose-50">
              Logout
            </button>
          </div>
        </header>

        {error && (
          <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-[#dfe7df] bg-[#f5f7f5]/90 p-5 shadow-sm">
              <p className="text-sm text-slate-500">{stat.label}</p>
              <p className="mt-4 text-3xl font-bold text-slate-900">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.5fr_0.8fr]">
          <div className="rounded-2xl border border-[#dfe7df] bg-[#f5f7f5]/90 p-6 shadow-sm">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <h2 className="text-xl font-semibold text-slate-900">Recent assessments</h2>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search item"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-500"
                />
                <select
                  value={productFilter}
                  onChange={(event) => setProductFilter(event.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-500"
                >
                  <option value="all">All items</option>
                  <option value="fruit">Fruit</option>
                  <option value="meat">Meat</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-500"
                >
                  <option value="all">All statuses</option>
                  <option value="Fresh">Fresh</option>
                  <option value="Questionable">Questionable</option>
                  <option value="Spoiled">Spoiled</option>
                  <option value="Overripe">Overripe</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
                Loading assessments...
              </div>
            ) : filteredAssessments.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
                No assessments match your current filters.
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                {filteredAssessments.slice(0, 8).map((item) => (
                  <div key={item.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{item.itemName || 'Unnamed item'}</p>
                      <p className="text-sm text-slate-500">
                        {item.productType || 'fruit'} • {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusClasses[item.result] || 'bg-slate-200 text-slate-700'}`}>
                        {item.result || 'Unknown'}
                      </span>
                      <span className="text-sm font-semibold text-slate-700">{item.score || 0}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#dfe7df] bg-[#f5f7f5]/90 p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Insights</h2>
            <ul className="mt-6 space-y-4 text-sm text-slate-600">
              {insights.map((insight) => (
                <li key={insight} className="rounded-xl bg-slate-50 p-3">
                  {insight}
                </li>
              ))}
            </ul>

            <div className="mt-8">
              <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Category mix</h3>
              <div className="mt-4 space-y-4">
                {productBreakdown.map((entry) => (
                  <div key={entry.label}>
                    <div className="mb-2 flex items-center justify-between text-sm text-slate-600">
                      <span>{entry.label}</span>
                      <span>{entry.count}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-200">
                      <div className="h-2.5 rounded-full bg-emerald-500" style={{ width: `${entry.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8">
          <PersonalStats assessments={assessments} />
        </div>
      </div>    </div>
  );
}
