import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationsApi } from '../api';
import useApi from '../hooks/useApi';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import PageLoader from '../components/ui/PageLoader';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi(
    () => notificationsApi.list({ page, limit: 20 }),
    [page],
  );

  async function open(notification) {
    if (!notification.isRead) await notificationsApi.markRead(notification._id);
    if (notification.link) navigate(notification.link);
    else reload();
  }

  async function markAll() {
    await notificationsApi.markAllRead();
    reload();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">Notifications</h1>
        {data?.unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={markAll}>
            Mark all as read
          </Button>
        )}
      </div>

      {loading && !data && <PageLoader />}
      <Alert>{error}</Alert>
      {data?.items.length === 0 && <EmptyState title="You're all caught up" />}

      {data?.items.length > 0 && (
        <Card className="p-0">
          <ul className="divide-y divide-slate-100">
            {data.items.map((n) => (
              <li key={n._id}>
                <button
                  type="button"
                  onClick={() => open(n)}
                  className={`flex w-full items-start gap-3 px-5 py-3 text-left hover:bg-slate-50 ${n.isRead ? '' : 'bg-indigo-50/50'}`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? 'bg-transparent' : 'bg-indigo-600'}`}
                    aria-label={n.isRead ? undefined : 'Unread'}
                  />
                  <span className="flex-1">
                    <span
                      className={`block text-sm ${n.isRead ? 'text-slate-600' : 'font-medium text-slate-900'}`}
                    >
                      {n.message}
                    </span>
                    <span className="text-xs text-slate-500">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  );
}
