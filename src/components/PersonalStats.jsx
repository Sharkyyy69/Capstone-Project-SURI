/**
 * PersonalStats — shows freshness trends over time, most-assessed products,
 * and a streak/milestone summary.
 *
 * Props:
 *   assessments {Array}  full history from the API
 */

const RESULT_COLORS = {
  Fresh:        '#10b981',
  Overripe:     '#f97316',
  Spoiled:      '#f43f5e',
  Questionable: '#f59e0b',
};

function MiniTrendBar({ assessments }) {
  // Group last 7 days by date, avg score per day
  const days = {};
  const now = Date.now();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    days[d.toLocaleDateString()] = [];
  }

  assessments.forEach(a => {
    const key = new Date(a.createdAt).toLocaleDateString();
    if (key in days) days[key].push(a.score ?? 0);
  });

  const entries = Object.entries(days).map(([date, scores]) => ({
    date,
    avg: scores.length ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : null,
    count: scores.length,
  }));

  const maxAvg = Math.max(...entries.map(e => e.avg ?? 0), 1);

  return (
    <div>
      <p className="text-sm font-semibold text-slate-700 mb-3">Score trend — last 7 days</p>
      <div className="flex items-end gap-1.5 h-20">
        {entries.map(({ date, avg, count }) => (
          <div key={date} className="flex flex-1 flex-col items-center gap-1">
            <div
              className="w-full rounded-t-md transition-all duration-500"
              style={{
                height: avg !== null ? `${Math.max(8, (avg / maxAvg) * 68)}px` : '4px',
                backgroundColor: avg !== null ? '#10b981' : '#e2e8f0',
              }}
              title={avg !== null ? `${date}: avg ${avg}% (${count} scan${count !== 1 ? 's' : ''})` : `${date}: no scans`}
            />
            <span className="text-[9px] text-slate-400">{date.slice(0, 5)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TopItems({ assessments }) {
  const counts = {};
  assessments.forEach(a => {
    const key = a.itemName || 'Unknown';
    counts[key] = (counts[key] || 0) + 1;
  });

  const sorted = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const max = sorted[0]?.[1] || 1;

  return (
    <div>
      <p className="text-sm font-semibold text-slate-700 mb-3">Most assessed items</p>
      <div className="space-y-2">
        {sorted.map(([name, count]) => (
          <div key={name}>
            <div className="flex justify-between text-xs text-slate-600 mb-0.5">
              <span>{name}</span>
              <span className="font-semibold">{count} scan{count !== 1 ? 's' : ''}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full bg-emerald-400 transition-all duration-500"
                style={{ width: `${(count / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
        {sorted.length === 0 && <p className="text-xs text-slate-400">No data yet.</p>}
      </div>
    </div>
  );
}

function ResultBreakdown({ assessments }) {
  const counts = { Fresh: 0, Overripe: 0, Spoiled: 0, Questionable: 0 };
  assessments.forEach(a => { if (a.result in counts) counts[a.result]++; });
  const total = assessments.length || 1;

  return (
    <div>
      <p className="text-sm font-semibold text-slate-700 mb-3">Result breakdown</p>
      <div className="space-y-2">
        {Object.entries(counts).map(([label, count]) => (
          <div key={label}>
            <div className="flex justify-between text-xs text-slate-600 mb-0.5">
              <span>{label}</span>
              <span>{Math.round((count / total) * 100)}% ({count})</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full transition-all duration-500"
                style={{ width: `${(count / total) * 100}%`, backgroundColor: RESULT_COLORS[label] }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PersonalStats({ assessments = [] }) {
  const total = assessments.length;
  const thisWeek = assessments.filter(a => Date.now() - new Date(a.createdAt).getTime() < 7 * 86400000).length;
  const freshRate = total ? Math.round((assessments.filter(a => a.result === 'Fresh').length / total) * 100) : 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">📊 Personal Statistics</h2>

      {/* Quick numbers */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        {[
          { label: 'Total scans',   value: total },
          { label: 'This week',     value: thisWeek },
          { label: 'Fresh rate',    value: `${freshRate}%` },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl bg-slate-50 p-3 text-center">
            <p className="text-xl font-bold text-slate-900">{value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-6 divide-y divide-slate-100">
        <div className="pt-0"><MiniTrendBar assessments={assessments} /></div>
        <div className="pt-5"><TopItems assessments={assessments} /></div>
        <div className="pt-5"><ResultBreakdown assessments={assessments} /></div>
      </div>
    </div>
  );
}
