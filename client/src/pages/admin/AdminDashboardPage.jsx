import { Link } from 'react-router-dom';
import { adminApi } from '../../api';
import useApi from '../../hooks/useApi';
import Card from '../../components/ui/Card';
import Alert from '../../components/ui/Alert';
import PageLoader from '../../components/ui/PageLoader';
import StatusBadge from '../../components/ui/StatusBadge';

const statLabels = {
  users: 'Registered users',
  suspendedUsers: 'Suspended users',
  openHelpRequests: 'Open help requests',
  completedHelpRequests: 'Help requests completed',
  openChallenges: 'Open challenges',
  posts: 'Community posts',
  openReports: 'Reports to review',
  creditsInWallets: 'Credits in wallets',
};

export default function AdminDashboardPage() {
  const { data, loading, error } = useApi(() => adminApi.dashboard(), []);

  if (loading) return <PageLoader />;
  if (error) return <Alert>{error}</Alert>;

  return (
    <div className="space-y-6">
      <AdminHeader title="Admin dashboard" />

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Object.entries(statLabels).map(([key, text]) => (
          <div key={key} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <dt className="text-xs text-slate-500">{text}</dt>
            <dd className="mt-1 text-2xl font-bold text-slate-900">{data.stats[key]}</dd>
          </div>
        ))}
      </dl>
      {data.stats.openReports > 0 && (
        <Alert>
          {data.stats.openReports} report(s) are waiting.{' '}
          <Link to="/admin/moderation" className="font-semibold underline">
            Review them
          </Link>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Newest users">
          <ul className="space-y-2 text-sm">
            {data.recentUsers.map((u) => (
              <li key={u._id}>
                <p className="font-medium text-slate-900">{u.name}</p>
                <p className="text-xs text-slate-500">{u.email}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Latest help requests">
          <ul className="space-y-2 text-sm">
            {data.recentHelpRequests.map((h) => (
              <li key={h._id} className="flex items-start justify-between gap-2">
                <Link to={`/help/${h._id}`} className="text-slate-900 hover:text-indigo-700">
                  {h.title}
                </Link>
                <StatusBadge status={h.status} />
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Latest challenges">
          <ul className="space-y-2 text-sm">
            {data.recentChallenges.map((c) => (
              <li key={c._id} className="flex items-start justify-between gap-2">
                <Link to={`/challenges/${c._id}`} className="text-slate-900 hover:text-indigo-700">
                  {c.title}
                </Link>
                <StatusBadge status={c.status} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

// Title plus links between the four admin pages.
export function AdminHeader({ title }) {
  const links = [
    ['/admin', 'Dashboard'],
    ['/admin/users', 'Users'],
    ['/admin/moderation', 'Moderation'],
    ['/admin/transactions', 'Transactions'],
  ];
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
      <nav className="flex flex-wrap gap-2" aria-label="Admin">
        {links.map(([to, text]) => (
          <Link
            key={to}
            to={to}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            {text}
          </Link>
        ))}
      </nav>
    </div>
  );
}
