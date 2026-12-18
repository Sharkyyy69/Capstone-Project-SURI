import { useEffect, useState } from 'react';
import AdminShell from '../../components/AdminShell';
import useAuthStore from '../../store/useAuthStore';
import api from '../../lib/api';
import { formatDate } from '../../lib/dates';
import { LoadError, Loading, Table } from './AdminParts';

export default function AdminUsers() {
  const { user: me } = useAuthStore();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState('');

  useEffect(() => {
    api.get('/admin/users')
      .then(({ data }) => setUsers(data.users))
      .catch((err) => setError(err.response?.data?.message || 'Accounts could not be loaded.'));
  }, []);

  const setRole = async (account, role) => {
    setSaving(account.id);
    setNotice('');
    try {
      const { data } = await api.patch(`/admin/users/${account.id}/role`, { role });
      setUsers((list) => list.map((u) => (u.id === account.id ? { ...u, role: data.user.role } : u)));
      setNotice(`${account.name} is now ${role === 'admin' ? 'an admin' : 'a regular user'}.`);
    } catch (err) {
      setNotice(err.response?.data?.message || 'The role could not be changed.');
    } finally {
      setSaving('');
    }
  };

  return (
    <AdminShell title="Users" description="Accounts that can sign in to SURI. Admins can open this area.">
      {notice && <p role="status" className="mb-4 rounded-md bg-mist px-4 py-2.5 font-semibold">{notice}</p>}
      {error && <LoadError>{error}</LoadError>}
      {!users && !error && <Loading />}
      {users && (
        <Table head={['Name', 'Role', 'Checks', 'Marked wrong', 'Joined', '']} empty={users.length === 0 ? 'No accounts yet.' : null}>
          {users.map((u) => {
            const isMe = u.id === me?.id;
            const isAdmin = u.role === 'admin';
            return (
              <tr key={u.id} className="hover:bg-mist/60">
                <td className="px-4 py-2.5">
                  <span className="block font-semibold">{u.name}{isMe && <span className="font-normal text-muted"> (you)</span>}</span>
                  <span className="block text-sm text-muted">{u.email}</span>
                </td>
                <td className="px-4 py-2.5">
                  <span className={`rounded px-2 py-0.5 text-sm font-bold ${isAdmin ? 'bg-[#14201A] text-mango' : 'bg-mist text-muted'}`}>
                    {isAdmin ? 'Admin' : 'User'}
                  </span>
                </td>
                <td className="px-4 py-2.5 tabular-nums">{u.checks}</td>
                <td className="px-4 py-2.5 tabular-nums">{u.feedback}</td>
                <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatDate(u.createdAt)}</td>
                <td className="px-4 py-2.5 text-right">
                  {!isMe && (
                    <button
                      type="button"
                      disabled={saving === u.id}
                      onClick={() => setRole(u, isAdmin ? 'user' : 'admin')}
                      className="h-9 whitespace-nowrap rounded-md border border-line px-3 text-sm font-semibold transition hover:bg-mist disabled:opacity-50"
                    >
                      {isAdmin ? 'Remove admin' : 'Make admin'}
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </Table>
      )}
    </AdminShell>
  );
}
