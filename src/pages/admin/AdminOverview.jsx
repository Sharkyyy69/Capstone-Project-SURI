import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminShell from '../../components/AdminShell';
import { Shape } from '../../components/FreshnessMark';
import { describeResult, TONE_CLASSES } from '../../lib/freshness';
import api from '../../lib/api';
import { LoadError, Loading, Panel } from './AdminParts';

const RESULT_ORDER = [
  { result: 'Fresh', type: 'fruit' },
  { result: 'Overripe', type: 'fruit' },
  { result: 'Questionable', type: 'meat' },
  { result: 'Spoiled', type: 'fruit' },
];

function dayLabel(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
}

function Totals({ totals }) {
  const cells = [
    { label: 'Accounts', value: totals.users, note: `${totals.admins} admin${totals.admins === 1 ? '' : 's'}`, to: '/admin/users' },
    { label: 'Checks', value: totals.checks, note: 'all time', to: '/admin/checks' },
    { label: 'Marked wrong', value: totals.feedback, note: 'by shoppers', to: '/admin/feedback' },
  ];
  return (
    <div className="grid divide-y divide-line rounded-lg border border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      {cells.map((c) => (
        <Link key={c.label} to={c.to} className="group px-5 py-4 transition hover:bg-mist">
          <span className="block text-sm font-semibold text-muted">{c.label}</span>
          <span className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tabular-nums">{c.value}</span>
            <span className="text-sm text-muted">{c.note}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

function PerDayChart({ days }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((sum, d) => sum + d.count, 0);
  return (
    <Panel title="Checks per day, last 14 days">
      <div className="px-4 pb-3 pt-4">
        <p className="mb-3 text-sm text-muted">{total} checks in this period. Busiest day: {max === 1 && total === 0 ? 'none yet' : `${max}`}.</p>
        <div className="relative flex h-44 items-end gap-[2px] border-b border-line" role="img" aria-label={`Checks per day. ${days.map((d) => `${dayLabel(d.date)}: ${d.count}`).join(', ')}`}>
          <span className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line" />
          <span className="pointer-events-none absolute -top-2.5 left-0 bg-paper pr-1 text-xs text-muted">{max}</span>
          {days.map((d) => (
            <div key={d.date} className="group relative flex h-full flex-1 items-end">
              <div
                className="w-full rounded-t bg-leaf transition group-hover:opacity-80"
                style={{ height: d.count ? `${(d.count / max) * 100}%` : '0' }}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs font-semibold text-paper group-hover:block">
                {dayLabel(d.date)}: {d.count} check{d.count === 1 ? '' : 's'}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-muted">
          <span>{dayLabel(days[0].date)}</span>
          <span>{dayLabel(days[days.length - 1].date)}</span>
        </div>
      </div>
    </Panel>
  );
}

function Breakdown({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <Panel title={title}>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-muted">No checks yet.</p>
      ) : (
        <ul className="space-y-3 px-4 py-4">
          {rows.map((r) => (
            <li key={r.key}>
              <div className="mb-1 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-semibold">
                  {r.mark}
                  {r.label}
                </span>
                <span className="tabular-nums text-muted">{r.count}</span>
              </div>
              <div className="h-2 rounded-full bg-mist">
                <div className={`h-2 rounded-full ${r.bar}`} style={{ width: `${(r.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/overview')
      .then(({ data: d }) => setData(d))
      .catch((err) => setError(err.response?.data?.message || 'The overview could not be loaded.'));
  }, []);

  const resultRows = data
    ? RESULT_ORDER.map(({ result, type }) => {
      const state = describeResult(result, type);
      const tone = TONE_CLASSES[state.tone];
      return {
        key: result,
        label: state.label,
        mark: <span className={tone.text}><Shape shape={state.shape} className="h-4 w-4" /></span>,
        bar: tone.fill,
        count: data.byResult.find((r) => r.result === result)?.count || 0,
      };
    })
    : [];

  const productRows = data
    ? data.byProduct.map((p) => ({ key: p.product, label: p.product, mark: null, bar: 'bg-ink/70', count: p.count }))
    : [];

  return (
    <AdminShell title="Overview" description="How SURI is being used across all accounts.">
      {error && <LoadError>{error}</LoadError>}
      {!data && !error && <Loading />}
      {data && (
        <div className="space-y-5">
          <Totals totals={data.totals} />
          <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <PerDayChart days={data.perDay} />
            <Breakdown title="Results" rows={resultRows} />
            <Breakdown title="Products" rows={productRows} />
          </div>
        </div>
      )}
    </AdminShell>
  );
}
