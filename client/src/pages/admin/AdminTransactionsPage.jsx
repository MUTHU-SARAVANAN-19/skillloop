import { useState } from 'react';
import { adminApi } from '../../api';
import useApi from '../../hooks/useApi';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import Alert from '../../components/ui/Alert';
import PageLoader from '../../components/ui/PageLoader';
import Pagination from '../../components/ui/Pagination';
import { AdminHeader } from './AdminDashboardPage';

const types = ['WELCOME_GRANT', 'HELP_HOLD', 'HELP_RELEASE', 'HELP_REFUND'];

// Read-only view of the whole credit ledger.
export default function AdminTransactionsPage() {
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const ledger = useApi(
    () => adminApi.transactions({ page, limit: 25, ...(type && { type }) }),
    [type, page],
  );

  const who = (person) => person?.name || 'System / held';

  return (
    <div className="space-y-6">
      <AdminHeader title="Transaction monitoring" />
      <Select
        name="type"
        aria-label="Transaction type"
        className="max-w-xs"
        value={type}
        onChange={(e) => {
          setType(e.target.value);
          setPage(1);
        }}
        options={types.map((t) => ({ value: t, label: t }))}
        placeholder="All types"
      />
      <Alert>{ledger.error}</Alert>
      {ledger.loading && !ledger.data && <PageLoader />}
      {ledger.data && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">From</th>
                <th className="px-4 py-3 font-medium">To</th>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 text-right font-medium">Credits</th>
                <th className="px-4 py-3 font-medium">Idempotency key</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ledger.data.items.map((t) => (
                <tr key={t._id}>
                  <td className="px-4 py-2 whitespace-nowrap text-slate-500">
                    {new Date(t.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs">{t.type}</td>
                  <td className="px-4 py-2">{who(t.senderId)}</td>
                  <td className="px-4 py-2">{who(t.receiverId)}</td>
                  <td className="px-4 py-2 text-slate-600">{t.description}</td>
                  <td className="px-4 py-2 text-right font-semibold">{t.amount}</td>
                  <td className="px-4 py-2 font-mono text-xs text-slate-500">{t.idempotencyKey}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {ledger.data && (
        <Pagination
          page={ledger.data.page}
          totalPages={ledger.data.totalPages}
          onChange={setPage}
        />
      )}
    </div>
  );
}
