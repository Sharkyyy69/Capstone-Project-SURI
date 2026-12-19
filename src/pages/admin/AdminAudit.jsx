import { useEffect, useState } from 'react';
import AdminShell from '../../components/AdminShell';
import api from '../../lib/api';
import { formatDate } from '../../lib/dates';
import { LoadError, Loading, Table } from './AdminParts';

const ACTION_LABELS = {
  'admin.login': 'Signed in to the admin area',
  'role.change': 'Changed an account role',
};

export default function AdminAudit() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/audit-logs')
      .then(({ data }) => setItems(data.items))
      .catch((err) => setError(err.response?.data?.message || 'Audit logs could not be loaded.'));
  }, []);

  return (
    <AdminShell title="Audit log" description="Every admin sign-in and administrative action, with the account and time it happened.">
      {error && <LoadError>{error}</LoadError>}
      {!items && !error && <Loading />}
      {items && (
        <Table
          head={['Account', 'Action', 'Details', 'Time']}
          empty={items.length === 0 ? 'No admin activity recorded yet.' : null}
        >
          {items.map((entry) => (
            <tr key={entry.id} className="hover:bg-mist/60">
              <td className="px-4 py-2.5 font-semibold">{entry.actorEmail}</td>
              <td className="px-4 py-2.5">{ACTION_LABELS[entry.action] || entry.action}</td>
              <td className="px-4 py-2.5 text-muted">{entry.target || '—'}</td>
              <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatDate(entry.createdAt, true)}</td>
            </tr>
          ))}
        </Table>
      )}
    </AdminShell>
  );
}
