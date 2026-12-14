import { useState } from 'react';
import { adminApi } from '../../api';
import { getErrorMessage } from '../../api/axios';
import useApi from '../../hooks/useApi';
import { label } from '../../utils/constants';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import PageLoader from '../../components/ui/PageLoader';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { AdminHeader } from './AdminDashboardPage';

const removeLabel = { POST: 'Remove post', COMMENT: 'Remove comment', USER: 'Suspend user' };

export default function AdminModerationPage() {
  const [status, setStatus] = useState('OPEN');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const reports = useApi(
    () => adminApi.reports({ page, limit: 10, ...(status && { status }) }),
    [status, page],
  );

  async function decide(id, decision) {
    setError('');
    try {
      await adminApi.decideReport(id, decision);
      reports.reload();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <AdminHeader title="Content moderation" />
      <Select
        name="status"
        aria-label="Report status"
        className="max-w-xs"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value);
          setPage(1);
        }}
        options={['OPEN', 'RESOLVED', 'DISMISSED'].map((s) => ({ value: s, label: label(s) }))}
        placeholder="All reports"
      />

      <Alert>{error || reports.error}</Alert>
      {reports.loading && !reports.data && <PageLoader />}
      {reports.data?.items.length === 0 && <EmptyState title="No reports here" />}

      <ul className="space-y-4">
        {reports.data?.items.map((report) => (
          <li key={report._id}>
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {label(report.targetType)} reported by {report.reporterId?.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {new Date(report.createdAt).toLocaleString()}
                  </p>
                </div>
                <span className="text-xs font-medium text-slate-600">{label(report.status)}</span>
              </div>
              <p className="mt-3 text-sm text-slate-700">
                <span className="font-medium">Reason:</span> {report.reason}
              </p>
              <blockquote className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-800">
                {report.target ? (
                  <>
                    {report.target.text}
                    {report.target.author && (
                      <span className="mt-1 block text-xs text-slate-500">
                        by {report.target.author}
                      </span>
                    )}
                  </>
                ) : (
                  'The reported item no longer exists.'
                )}
              </blockquote>
              {report.status === 'OPEN' ? (
                <div className="mt-4 flex gap-2">
                  <Button size="sm" variant="danger" onClick={() => decide(report._id, 'RESOLVED')}>
                    {removeLabel[report.targetType]}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => decide(report._id, 'DISMISSED')}
                  >
                    Dismiss report
                  </Button>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-500">Handled by {report.resolvedBy?.name}</p>
              )}
            </Card>
          </li>
        ))}
      </ul>
      {reports.data && (
        <Pagination
          page={reports.data.page}
          totalPages={reports.data.totalPages}
          onChange={setPage}
        />
      )}
    </div>
  );
}
