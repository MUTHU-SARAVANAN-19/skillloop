import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Coins, Lock } from 'lucide-react';
import { walletApi } from '../api';
import { useAuth } from '../context/AuthContext';
import useApi from '../hooks/useApi';
import Card from '../components/ui/Card';
import Select from '../components/ui/Select';
import Alert from '../components/ui/Alert';
import PageLoader from '../components/ui/PageLoader';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';

const typeLabels = {
  WELCOME_GRANT: 'Welcome grant',
  HELP_HOLD: 'Held for a request',
  HELP_RELEASE: 'Help payment',
  HELP_REFUND: 'Refund',
};

export default function WalletPage() {
  const { user } = useAuth();
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const wallet = useApi(() => walletApi.get(), []);
  const ledger = useApi(
    () => walletApi.transactions({ page, limit: 15, ...(type && { type }) }),
    [type, page],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Wallet</h1>
        <p className="mt-1 text-sm text-slate-600">
          1 credit = 1 minute of help. Credits are community points with no cash value.
        </p>
      </div>

      <Alert>{wallet.error}</Alert>
      {wallet.data && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <Coins className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm text-slate-500">Available</p>
                <p className="text-3xl font-bold text-slate-900">{wallet.data.wallet.balance}</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <Lock className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm text-slate-500">Held for your open requests</p>
                <p className="text-3xl font-bold text-slate-900">{wallet.data.wallet.held}</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      <Card
        title="Transaction history"
        action={
          <Select
            name="type"
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
            options={Object.entries(typeLabels).map(([value, text]) => ({ value, label: text }))}
            placeholder="All types"
          />
        }
      >
        {ledger.loading && !ledger.data && <PageLoader />}
        <Alert>{ledger.error}</Alert>
        {ledger.data?.items.length === 0 && <EmptyState title="No transactions yet" />}
        {ledger.data?.items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium">Type</th>
                  <th className="py-2 pr-4 font-medium">Details</th>
                  <th className="py-2 text-right font-medium">Credits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledger.data.items.map((t) => {
                  const incoming = t.receiverId?._id === user._id;
                  // A payment I made came from credits already held, so my balance didn't change again.
                  const fromHeld = t.type === 'HELP_RELEASE' && !incoming;
                  return (
                    <tr key={t._id}>
                      <td className="py-2 pr-4 whitespace-nowrap text-slate-500">
                        {new Date(t.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-2 pr-4 whitespace-nowrap">{typeLabels[t.type]}</td>
                      <td className="py-2 pr-4 text-slate-700">
                        {t.relatedRequestId ? (
                          <Link
                            to={`/help/${t.relatedRequestId._id}`}
                            className="hover:text-indigo-700"
                          >
                            {t.description}
                          </Link>
                        ) : (
                          t.description
                        )}
                      </td>
                      <td
                        className={`py-2 text-right font-semibold whitespace-nowrap ${
                          fromHeld
                            ? 'text-slate-500'
                            : incoming
                              ? 'text-emerald-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {fromHeld
                          ? `${t.amount} (from held)`
                          : `${incoming ? '+' : '−'}${t.amount}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {ledger.data && (
          <Pagination
            page={ledger.data.page}
            totalPages={ledger.data.totalPages}
            onChange={setPage}
          />
        )}
      </Card>
    </div>
  );
}
