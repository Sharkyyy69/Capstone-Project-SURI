import { useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import AdminShell from '../../components/AdminShell';
import FreshnessMark from '../../components/FreshnessMark';
import api from '../../lib/api';
import { formatDate } from '../../lib/dates';
import { LoadError, Loading, Table, Thumb } from './AdminParts';

const RESULTS = [
  { value: '', label: 'All results' },
  { value: 'Fresh', label: 'Fresh' },
  { value: 'Overripe', label: 'Overripe (fruit)' },
  { value: 'Questionable', label: 'Less fresh (meat)' },
  { value: 'Spoiled', label: 'Spoiled' },
];

export default function AdminChecks() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [result, setResult] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // Wait for typing to pause before searching.
  useEffect(() => {
    const id = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 300);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => {
    let active = true;
    setError('');
    api.get('/admin/assessments', { params: { q: search, result, page } })
      .then(({ data: d }) => { if (active) setData(d); })
      .catch((err) => { if (active) setError(err.response?.data?.message || 'Checks could not be loaded.'); });
    return () => { active = false; };
  }, [search, result, page]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <AdminShell title="Checks" description="Every check from every account, newest first.">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[16rem] flex-1">
          <span className="sr-only">Search checks</span>
          <Icon icon="lucide:search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by product, name or email"
            className="h-10 w-full rounded-md border border-line bg-paper pl-9 pr-3 text-ink placeholder:text-muted focus:border-leaf focus:outline-none"
          />
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold text-muted">
          Result
          <select
            value={result}
            onChange={(e) => { setResult(e.target.value); setPage(1); }}
            className="h-10 rounded-md border border-line bg-paper px-2 text-ink"
          >
            {RESULTS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </label>
        {data && <span className="text-sm text-muted">{data.total} found</span>}
      </div>

      {error && <LoadError>{error}</LoadError>}
      {!data && !error && <Loading />}
      {data && (
        <>
          <Table
            head={['Product', 'Result', 'Score', 'Checked by', 'Date', 'Marked wrong']}
            empty={data.items.length === 0 ? 'No checks match.' : null}
          >
            {data.items.map((a) => (
              <tr key={a.id} className="hover:bg-mist/60">
                <td className="px-4 py-2">
                  <span className="flex items-center gap-3">
                    <Thumb src={a.imageUrl} type={a.productType} />
                    <span>
                      <span className="block font-semibold">{a.itemName}</span>
                      <span className="block text-sm capitalize text-muted">{a.productType}</span>
                    </span>
                  </span>
                </td>
                <td className="px-4 py-2"><FreshnessMark result={a.result} productType={a.productType} /></td>
                <td className="px-4 py-2 tabular-nums">{a.score}</td>
                <td className="px-4 py-2">
                  <span className="block font-semibold">{a.user?.name}</span>
                  <span className="block text-sm text-muted">{a.user?.email}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-2 text-muted">{formatDate(a.createdAt, true)}</td>
                <td className="px-4 py-2">
                  {a._count?.feedbacks ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-plum">
                      <Icon icon="lucide:flag" className="h-4 w-4" /> Yes
                    </span>
                  ) : (
                    <span className="text-muted">No</span>
                  )}
                </td>
              </tr>
            ))}
          </Table>

          {pages > 1 && (
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="h-9 rounded-md border border-line px-3 font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-muted">Page {page} of {pages}</span>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}
                className="h-9 rounded-md border border-line px-3 font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </AdminShell>
  );
}
