import { useCallback, useEffect, useState } from 'react';
import AdminShell from '../../components/AdminShell';
import api from '../../lib/api';
import { formatDate } from '../../lib/dates';
import { LoadError, Loading, Table } from './AdminParts';

const EMPTY_FILTERS = { q: '', type: '', status: '', from: '', to: '' };

const inputClass =
  'h-10 rounded-md border border-line bg-paper px-3 text-sm text-ink focus:outline-none focus:border-leaf';

function DetailRow({ label, value }) {
  return (
    <div className="grid gap-1 border-b border-line py-3 last:border-0 sm:grid-cols-[160px_1fr] sm:gap-4">
      <dt className="text-sm font-semibold text-muted">{label}</dt>
      <dd className="text-sm text-ink">{value || '—'}</dd>
    </div>
  );
}

function LogDetail({ log, onClose }) {
  if (!log) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" role="dialog" aria-modal="true" aria-label={`Audit entry ${log.logCode}`}>
      <div className="w-full max-w-xl rounded-lg border border-line bg-paper p-5 shadow-xl">
        <div className="mb-2 flex items-start justify-between gap-4">
          <h2 className="text-lg font-extrabold">{log.logCode}</h2>
          <button type="button" onClick={onClose} className="rounded-md border border-line px-3 py-1 text-sm font-semibold hover:bg-mist">
            Close
          </button>
        </div>
        <dl>
          <DetailRow label="Log ID" value={log.logCode} />
          <DetailRow label="User ID" value={log.userId} />
          <DetailRow label="User Name" value={log.userName} />
          <DetailRow label="User Role" value={log.userRole} />
          <DetailRow label="Activity Type" value={log.activityType} />
          <DetailRow label="Activity Description" value={log.description} />
          <DetailRow label="Status" value={log.status} />
          <DetailRow label="Date and Time" value={formatDate(log.createdAt, true)} />
        </dl>
      </div>
    </div>
  );
}

export default function AdminAudit() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(async (nextFilters, nextPage) => {
    setError('');
    const params = { page: nextPage };
    Object.entries(nextFilters).forEach(([key, value]) => {
      if (value) params[key] = value;
    });
    try {
      const { data: payload } = await api.get('/admin/audit-logs', { params });
      setData(payload);
    } catch (err) {
      setError(err.response?.data?.message || 'Audit logs could not be loaded.');
    }
  }, []);

  useEffect(() => {
    load(applied, page);
  }, [load, applied, page]);

  const setFilter = (key) => (event) => {
    setFilters((current) => ({ ...current, [key]: event.target.value }));
  };

  const applyFilters = (event) => {
    event.preventDefault();
    setPage(1);
    setApplied(filters);
  };

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setPage(1);
  };

  const exportCsv = async () => {
    const params = {};
    Object.entries(applied).forEach(([key, value]) => {
      if (value) params[key] = value;
    });
    try {
      const { data: blob } = await api.get('/admin/audit-logs/export', { params, responseType: 'blob' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('The audit export could not be generated.');
    }
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <AdminShell
      title="Audit logs"
      description="Every recorded activity with the account, action and time it happened. Entries cannot be edited or removed."
    >
      <form onSubmit={applyFilters} className="mb-4 flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-sm font-semibold text-muted">
          Search user or description
          <input type="search" value={filters.q} onChange={setFilter('q')} placeholder="Name, email, LOG-0001…" className={`${inputClass} w-56`} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-muted">
          Activity type
          <select value={filters.type} onChange={setFilter('type')} className={`${inputClass} w-44`}>
            <option value="">All types</option>
            {(data?.activityTypes || []).map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-muted">
          Status
          <select value={filters.status} onChange={setFilter('status')} className={`${inputClass} w-36`}>
            <option value="">All statuses</option>
            <option value="Success">Success</option>
            <option value="Failed">Failed</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-muted">
          From
          <input type="date" value={filters.from} onChange={setFilter('from')} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-muted">
          To
          <input type="date" value={filters.to} onChange={setFilter('to')} className={inputClass} />
        </label>
        <button type="submit" className="h-10 rounded-md bg-leaf px-4 text-sm font-bold text-white transition hover:opacity-90">
          Apply
        </button>
        <button type="button" onClick={clearFilters} className="h-10 rounded-md border border-line px-4 text-sm font-semibold transition hover:bg-mist">
          Clear
        </button>
        <button type="button" onClick={exportCsv} className="ml-auto h-10 rounded-md border border-line px-4 text-sm font-semibold transition hover:bg-mist">
          Export CSV
        </button>
      </form>

      {error && <LoadError>{error}</LoadError>}
      {!data && !error && <Loading />}
      {data && (
        <Table
          head={['Log ID', 'Account', 'Role', 'Activity', 'Description', 'Status', 'Time']}
          empty={data.items.length === 0 ? 'No activities match these filters.' : null}
        >
          {data.items.map((entry) => (
            <tr
              key={entry.id}
              onClick={() => setSelected(entry)}
              className="cursor-pointer hover:bg-mist/60"
            >
              <td className="whitespace-nowrap px-4 py-2.5 font-bold">{entry.logCode}</td>
              <td className="px-4 py-2.5">{entry.userName}</td>
              <td className="whitespace-nowrap px-4 py-2.5 text-muted">{entry.userRole}</td>
              <td className="whitespace-nowrap px-4 py-2.5">{entry.activityType}</td>
              <td className="px-4 py-2.5">{entry.description}</td>
              <td className="whitespace-nowrap px-4 py-2.5">
                <span className={`rounded px-2 py-0.5 text-sm font-bold ${
                  entry.status === 'Failed' ? 'border-2 border-plum bg-plum-soft text-plum' : 'bg-mist text-leaf'
                }`}>
                  {entry.status}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatDate(entry.createdAt, true)}</td>
            </tr>
          ))}
        </Table>
      )}

      {data && (
        <div className="mt-4 flex items-center justify-between text-sm text-muted">
          <span>{data.total} recorded activities</span>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-md border border-line px-3 py-1.5 font-semibold disabled:opacity-40">
              Previous
            </button>
            <span className="px-2 py-1.5 tabular-nums">Page {data.page} of {totalPages}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-md border border-line px-3 py-1.5 font-semibold disabled:opacity-40">
              Next
            </button>
          </div>
        </div>
      )}

      <LogDetail log={selected} onClose={() => setSelected(null)} />
    </AdminShell>
  );
}
