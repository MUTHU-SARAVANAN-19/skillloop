import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { helpApi } from '../../api';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { label } from '../../utils/constants';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import StatusBadge from '../../components/ui/StatusBadge';
import PageLoader from '../../components/ui/PageLoader';
import Avatar from '../../components/Avatar';

export default function HelpRequestDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi(() => helpApi.getById(id), [id]);
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading && !data) return <PageLoader />;
  if (error) return <Alert>{error}</Alert>;

  const { helpRequest, offers, myOffer } = data;
  const isCreator = helpRequest.creatorId._id === user._id;
  const isHelper = helpRequest.helperId?._id === user._id;

  // Runs a button's API call, shows any error, then reloads the page data.
  async function run(action) {
    setBusy(true);
    setActionError('');
    try {
      await action();
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link to="/help" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
        ← Back to HelpLoop
      </Link>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-xl font-semibold text-slate-900">{helpRequest.title}</h1>
          <StatusBadge status={helpRequest.status} />
        </div>
        <p className="mt-3 text-sm whitespace-pre-line text-slate-700">{helpRequest.description}</p>
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-4">
          <Detail term="Category" value={label(helpRequest.category)} />
          <Detail term="Time needed" value={`${helpRequest.estimatedMinutes} minutes`} />
          <Detail term="Credits" value={helpRequest.estimatedMinutes} />
          <Detail term="Posted" value={new Date(helpRequest.createdAt).toLocaleDateString()} />
        </dl>
        <div className="mt-5 flex flex-wrap gap-6 border-t border-slate-100 pt-4">
          <Person title="Asked by" person={helpRequest.creatorId} />
          {helpRequest.helperId && <Person title="Helper" person={helpRequest.helperId} />}
        </div>
      </Card>

      <Alert>{actionError}</Alert>

      {isCreator && (
        <CreatorPanel helpRequest={helpRequest} offers={offers} busy={busy} run={run} />
      )}
      {isHelper && <HelperPanel helpRequest={helpRequest} busy={busy} run={run} />}
      {!isCreator && !isHelper && (
        <OfferPanel helpRequest={helpRequest} myOffer={myOffer} busy={busy} run={run} />
      )}
    </div>
  );
}

function CreatorPanel({ helpRequest, offers, busy, run }) {
  const { status, _id } = helpRequest;
  const canCancel = status === 'OPEN' || status === 'IN_PROGRESS';

  return (
    <Card title={status === 'OPEN' ? `Offers (${offers.length})` : 'Your request'}>
      {status === 'AWAITING_CONFIRMATION' && (
        <div className="mb-4 rounded-lg bg-violet-50 p-4 text-sm text-violet-900">
          <p>
            {helpRequest.helperId.name} says the help is done. Confirming sends{' '}
            <strong>{helpRequest.estimatedMinutes} credits</strong> to them.
          </p>
          <Button className="mt-3" loading={busy} onClick={() => run(() => helpApi.complete(_id))}>
            Confirm help received
          </Button>
        </div>
      )}
      {status === 'IN_PROGRESS' && (
        <p className="mb-4 text-sm text-slate-600">
          {helpRequest.helperId.name} is helping you. You can confirm once they mark it as done.
        </p>
      )}
      {status === 'COMPLETED' && (
        <p className="text-sm text-emerald-700">
          Completed. {helpRequest.estimatedMinutes} credits were sent to your helper.
        </p>
      )}
      {status === 'CANCELLED' && (
        <p className="text-sm text-slate-600">Cancelled. Your credits were refunded.</p>
      )}

      {status === 'OPEN' &&
        (offers.length === 0 ? (
          <p className="text-sm text-slate-500">
            No offers yet. You'll get a notification when someone offers.
          </p>
        ) : (
          <ul className="space-y-3">
            {offers.map((offer) => (
              <li
                key={offer._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
              >
                <div className="flex items-start gap-3">
                  <Avatar user={offer.helperId} size="sm" />
                  <div>
                    <Link
                      to={`/users/${offer.helperId._id}`}
                      className="font-medium text-slate-900 hover:text-indigo-700"
                    >
                      {offer.helperId.name}
                    </Link>
                    <p className="text-sm text-slate-600">{offer.message || 'No message'}</p>
                  </div>
                </div>
                {offer.status === 'PENDING' ? (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      loading={busy}
                      onClick={() => run(() => helpApi.respondToOffer(offer._id, 'ACCEPTED'))}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => run(() => helpApi.respondToOffer(offer._id, 'REJECTED'))}
                    >
                      Decline
                    </Button>
                  </div>
                ) : (
                  <StatusBadge status={offer.status} />
                )}
              </li>
            ))}
          </ul>
        ))}

      {canCancel && (
        <Button
          className="mt-4"
          variant="secondary"
          disabled={busy}
          onClick={() => run(() => helpApi.cancel(_id))}
        >
          Cancel request and refund credits
        </Button>
      )}
    </Card>
  );
}

function HelperPanel({ helpRequest, busy, run }) {
  const messages = {
    AWAITING_CONFIRMATION: 'You marked this as done. Waiting for the requester to confirm.',
    COMPLETED: `Confirmed! You earned ${helpRequest.estimatedMinutes} credits.`,
    CANCELLED: 'The requester cancelled this request.',
  };

  return (
    <Card title="You are the helper">
      {helpRequest.status === 'IN_PROGRESS' ? (
        <>
          <p className="text-sm text-slate-600">
            When you've finished helping, mark it as done. You'll receive{' '}
            {helpRequest.estimatedMinutes} credits after the requester confirms.
          </p>
          <Button
            className="mt-3"
            loading={busy}
            onClick={() => run(() => helpApi.markDone(helpRequest._id))}
          >
            Mark as done
          </Button>
        </>
      ) : (
        <p className="text-sm text-slate-600">{messages[helpRequest.status]}</p>
      )}
    </Card>
  );
}

function OfferPanel({ helpRequest, myOffer, busy, run }) {
  const [message, setMessage] = useState('');

  if (myOffer) {
    return (
      <Card title="Your offer">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={myOffer.status} />
          <p className="text-sm text-slate-600">{myOffer.message || 'No message'}</p>
        </div>
        {myOffer.status === 'PENDING' && (
          <Button
            className="mt-3"
            size="sm"
            variant="secondary"
            loading={busy}
            onClick={() => run(() => helpApi.respondToOffer(myOffer._id, 'WITHDRAWN'))}
          >
            Withdraw offer
          </Button>
        )}
      </Card>
    );
  }

  if (helpRequest.status !== 'OPEN') {
    return (
      <Card>
        <p className="text-sm text-slate-600">This request is no longer taking offers.</p>
      </Card>
    );
  }

  return (
    <Card title="Offer to help">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => helpApi.offer(helpRequest._id, { message }));
        }}
        className="space-y-3"
      >
        <textarea
          aria-label="Message to the requester"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Explain how you can help and when you're free."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-200 focus:outline-none"
        />
        <Button type="submit" loading={busy}>
          Send offer
        </Button>
      </form>
    </Card>
  );
}

function Detail({ term, value }) {
  return (
    <div>
      <dt className="text-slate-500">{term}</dt>
      <dd className="font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function Person({ title, person }) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-slate-500 uppercase">{title}</p>
      <Link
        to={`/users/${person._id}`}
        className="flex items-center gap-2 text-sm font-medium text-slate-900 hover:text-indigo-700"
      >
        <Avatar user={person} size="sm" /> {person.name}
      </Link>
    </div>
  );
}
