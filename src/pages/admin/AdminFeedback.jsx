import { useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import AdminShell from '../../components/AdminShell';
import FreshnessMark from '../../components/FreshnessMark';
import api from '../../lib/api';
import { formatDate } from '../../lib/dates';
import { LoadError, Loading, Table, Thumb } from './AdminParts';

export default function AdminFeedback() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/feedback')
      .then(({ data }) => setItems(data.items))
      .catch((err) => setError(err.response?.data?.message || 'Feedback could not be loaded.'));
  }, []);

  return (
    <AdminShell
      title="Feedback"
      description="Results that shoppers said were wrong. Use these to find photos the model gets wrong."
    >
      {error && <LoadError>{error}</LoadError>}
      {!items && !error && <Loading />}
      {items && (
        <Table
          head={['Product', 'SURI said', 'Shopper says', 'Comment', 'From', 'Date']}
          empty={items.length === 0 ? 'No one has marked a result as wrong yet.' : null}
        >
          {items.map((f) => (
            <tr key={f.id} className="align-top hover:bg-mist/60">
              <td className="px-4 py-2">
                <span className="flex items-center gap-3">
                  <Thumb src={f.assessment?.imageUrl} type={f.assessment?.productType} />
                  <span>
                    <span className="block font-semibold">{f.assessment?.itemName}</span>
                    <span className="block text-sm text-muted">Score {f.assessment?.score}</span>
                  </span>
                </span>
              </td>
              <td className="px-4 py-2"><FreshnessMark result={f.assessment?.result} productType={f.assessment?.productType} /></td>
              <td className="px-4 py-2">
                <span className="flex items-center gap-1.5">
                  <Icon icon="lucide:arrow-right" className="h-4 w-4 text-muted" aria-hidden="true" />
                  <FreshnessMark result={f.correctedResult} productType={f.assessment?.productType} />
                </span>
              </td>
              <td className="max-w-xs px-4 py-2">{f.comment || <span className="text-muted">None</span>}</td>
              <td className="px-4 py-2">
                <span className="block font-semibold">{f.user?.name}</span>
                <span className="block text-sm text-muted">{f.user?.email}</span>
              </td>
              <td className="whitespace-nowrap px-4 py-2 text-muted">{formatDate(f.createdAt, true)}</td>
            </tr>
          ))}
        </Table>
      )}
    </AdminShell>
  );
}
