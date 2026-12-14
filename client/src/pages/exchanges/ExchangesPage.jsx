import { useState } from 'react';
import { Link } from 'react-router-dom';
import { exchangesApi } from '../../api';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Alert from '../../components/ui/Alert';
import StatusBadge from '../../components/ui/StatusBadge';
import PageLoader from '../../components/ui/PageLoader';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import Avatar from '../../components/Avatar';

const tabs = [
  { value: 'received', label: 'Received' },
  { value: 'sent', label: 'Sent' },
  { value: 'all', label: 'All' },
];

export default function ExchangesPage() {
  const [box, setBox] = useState('received');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi(
    () => exchangesApi.list({ box, page, limit: 10 }),
    [box, page],
  );

  function changeTab(value) {
    setBox(value);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Skill exchanges</h1>
          <p className="mt-1 text-sm text-slate-600">
            Teach each other. Exchanges never cost credits.
          </p>
        </div>
        <Link to="/discover" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
          Find someone to exchange with
        </Link>
      </div>

      <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            role="tab"
            aria-selected={box === tab.value}
            onClick={() => changeTab(tab.value)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
              box === tab.value
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && !data && <PageLoader />}
      <Alert>{error}</Alert>
      {data && data.items.length === 0 && (
        <EmptyState
          title="No exchanges here yet"
          text="Visit Discover to find someone to learn from."
        />
      )}
      {data && (
        <ul className="space-y-4">
          {data.items.map((exchange) => (
            <li key={exchange._id}>
              <ExchangeCard exchange={exchange} onChange={reload} />
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  );
}

function ExchangeCard({ exchange, onChange }) {
  const { user } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const iAmRequester = exchange.requesterId._id === user._id;
  const other = iAmRequester ? exchange.receiverId : exchange.requesterId;
  // From my point of view: what I learn and what I teach.
  const iLearn = iAmRequester ? exchange.requestedSkill : exchange.offeredSkill;
  const iTeach = iAmRequester ? exchange.offeredSkill : exchange.requestedSkill;
  const iConfirmed = iAmRequester ? exchange.requesterConfirmed : exchange.receiverConfirmed;
  const myFeedback = exchange.feedback.find((f) => f.fromUserId === user._id);
  const theirFeedback = exchange.feedback.find((f) => f.fromUserId !== user._id);

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
      onChange();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Link to={`/users/${other._id}`} className="flex items-center gap-3">
          <Avatar user={other} size="sm" />
          <div>
            <p className="font-medium text-slate-900">{other.name}</p>
            <p className="text-xs text-slate-500">
              {iAmRequester ? 'You sent this request' : 'Sent to you'} ·{' '}
              {new Date(exchange.createdAt).toLocaleDateString()}
            </p>
          </div>
        </Link>
        <StatusBadge status={exchange.status} />
      </div>

      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-slate-500">You learn</dt>
          <dd className="font-medium text-slate-900">{iLearn?.name || 'Nothing'}</dd>
        </div>
        <div>
          <dt className="text-slate-500">You teach</dt>
          <dd className="font-medium text-slate-900">{iTeach?.name || 'Nothing (one-way)'}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Session</dt>
          <dd className="font-medium text-slate-900">{exchange.proposedDuration} minutes</dd>
        </div>
      </dl>
      {exchange.message && (
        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
          “{exchange.message}”
        </p>
      )}

      <div className="mt-4 space-y-3">
        <Alert>{error}</Alert>

        {exchange.status === 'PENDING' && !iAmRequester && (
          <div className="flex gap-2">
            <Button
              size="sm"
              loading={busy}
              onClick={() => run(() => exchangesApi.setStatus(exchange._id, 'ACCEPTED'))}
            >
              Accept
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => run(() => exchangesApi.setStatus(exchange._id, 'REJECTED'))}
            >
              Reject
            </Button>
          </div>
        )}
        {exchange.status === 'PENDING' && iAmRequester && (
          <Button
            size="sm"
            variant="secondary"
            loading={busy}
            onClick={() => run(() => exchangesApi.setStatus(exchange._id, 'CANCELLED'))}
          >
            Cancel request
          </Button>
        )}

        {exchange.status === 'ACCEPTED' &&
          (iConfirmed ? (
            <p className="text-sm text-slate-600">
              You marked this as completed. Waiting for {other.name} to confirm.
            </p>
          ) : (
            <Button
              size="sm"
              loading={busy}
              onClick={() => run(() => exchangesApi.complete(exchange._id))}
            >
              Mark as completed
            </Button>
          ))}

        {exchange.status === 'COMPLETED' &&
          (myFeedback ? (
            <p className="text-sm text-slate-600">You rated this exchange {myFeedback.rating}/5.</p>
          ) : (
            <FeedbackForm
              busy={busy}
              onSubmit={(values) => run(() => exchangesApi.feedback(exchange._id, values))}
            />
          ))}
        {theirFeedback && (
          <p className="text-sm text-slate-600">
            {other.name} rated it {theirFeedback.rating}/5
            {theirFeedback.comment && `: “${theirFeedback.comment}”`}
          </p>
        )}
      </div>
    </Card>
  );
}

function FeedbackForm({ busy, onSubmit }) {
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit({ rating: Number(rating), comment });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <Select
        label="Your rating"
        name="rating"
        value={rating}
        onChange={(e) => setRating(e.target.value)}
        options={[5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${n} / 5` }))}
        className="sm:w-32"
      />
      <input
        aria-label="Comment (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Comment (optional)"
        maxLength={500}
        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-200 focus:outline-none"
      />
      <Button type="submit" size="md" loading={busy}>
        Send feedback
      </Button>
    </form>
  );
}
