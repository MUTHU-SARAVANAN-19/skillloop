import { useState } from 'react';
import { adminApi } from '../../api';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import PageLoader from '../../components/ui/PageLoader';
import Pagination from '../../components/ui/Pagination';
import { AdminHeader } from './AdminDashboardPage';

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [form, setForm] = useState({ q: '', status: '' });
  const [filters, setFilters] = useState({ q: '', status: '' });
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const users = useApi(() => {
    const params = { page, limit: 20 };
    if (filters.q) params.q = filters.q;
    if (filters.status) params.status = filters.status;
    return adminApi.users(params);
  }, [filters, page]);

  async function setStatus(userId, status) {
    setError('');
    try {
      await adminApi.setUserStatus(userId, status);
      users.reload();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <AdminHeader title="User management" />
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setFilters(form);
          }}
          className="grid gap-3 sm:grid-cols-3 sm:items-end"
        >
          <Input
            label="Name or email"
            name="q"
            value={form.q}
            onChange={(e) => setForm({ ...form, q: e.target.value })}
          />
          <Select
            label="Status"
            name="status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            options={[
              { value: 'ACTIVE', label: 'Active' },
              { value: 'SUSPENDED', label: 'Suspended' },
            ]}
            placeholder="Any status"
          />
          <Button type="submit">Search</Button>
        </form>
      </Card>

      <Alert>{error || users.error}</Alert>
      {users.loading && !users.data && <PageLoader />}
      {users.data && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.data.items.map((u) => (
                <tr key={u._id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3 text-slate-600">{u.role}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        u.status === 'ACTIVE' ? 'text-emerald-700' : 'font-medium text-rose-700'
                      }
                    >
                      {u.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u._id !== me._id &&
                      (u.status === 'ACTIVE' ? (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setStatus(u._id, 'SUSPENDED')}
                        >
                          Suspend
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setStatus(u._id, 'ACTIVE')}
                        >
                          Reactivate
                        </Button>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {users.data && (
        <Pagination page={users.data.page} totalPages={users.data.totalPages} onChange={setPage} />
      )}
    </div>
  );
}
