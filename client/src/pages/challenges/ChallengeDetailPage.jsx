import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { challengesApi } from '../../api';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { label } from '../../utils/constants';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Alert from '../../components/ui/Alert';
import StatusBadge from '../../components/ui/StatusBadge';
import PageLoader from '../../components/ui/PageLoader';
import Avatar from '../../components/Avatar';

export default function ChallengeDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi(() => challengesApi.getById(id), [id]);
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading && !data) return <PageLoader />;
  if (error) return <Alert>{error}</Alert>;

  const { challenge, team, myApplication, isMember } = data;
  const isCreator = challenge.creatorId._id === user._id;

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
      <Link to="/challenges" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
        ← Back to challenges
      </Link>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-xl font-semibold text-slate-900">{challenge.title}</h1>
          <StatusBadge status={challenge.status} />
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {label(challenge.category)} · posted by {challenge.creatorId.name}
        </p>
        <h2 className="mt-5 text-sm font-medium text-slate-900">The problem</h2>
        <p className="mt-1 text-sm whitespace-pre-line text-slate-700">{challenge.description}</p>
        {challenge.expectedOutcomes && (
          <>
            <h2 className="mt-4 text-sm font-medium text-slate-900">Expected outcomes</h2>
            <p className="mt-1 text-sm whitespace-pre-line text-slate-700">
              {challenge.expectedOutcomes}
            </p>
          </>
        )}
        <h2 className="mt-4 text-sm font-medium text-slate-900">Skills needed</h2>
        <ul className="mt-2 flex flex-wrap gap-2">
          {challenge.requiredSkills.map((skill) => (
            <li
              key={skill._id}
              className="rounded-full bg-violet-50 px-3 py-1 text-sm font-medium text-violet-700"
            >
              {skill.name}
            </li>
          ))}
        </ul>
      </Card>

      <Alert>{actionError}</Alert>

      <Card
        title={`Team (${team.members.length} of ${challenge.maxTeamSize})`}
        action={
          isMember && (
            <Link
              to={`/challenges/${id}/team`}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Open team dashboard
            </Link>
          )
        }
      >
        <ul className="flex flex-wrap gap-4">
          {team.members.map((member) => (
            <li key={member.userId._id} className="flex items-center gap-2 text-sm">
              <Avatar user={member.userId} size="sm" />
              <span className="font-medium text-slate-900">{member.userId.name}</span>
              {member.role === 'OWNER' && <span className="text-xs text-slate-500">(owner)</span>}
            </li>
          ))}
        </ul>
      </Card>

      {isCreator && <CreatorPanel challenge={challenge} busy={busy} run={run} />}
      {!isCreator && !isMember && (
        <ApplyPanel challenge={challenge} myApplication={myApplication} busy={busy} run={run} />
      )}
    </div>
  );
}

function CreatorPanel({ challenge, busy, run }) {
  const applications = useApi(() => challengesApi.applications(challenge._id), [challenge._id]);

  function respond(appId, status) {
    run(async () => {
      await challengesApi.respondToApplication(appId, status);
      applications.reload();
    });
  }

  const pending = applications.data?.applications.filter((a) => a.status === 'PENDING') || [];

  return (
    <Card
      title={`Applications (${pending.length} waiting)`}
      action={
        <Select
          name="status"
          aria-label="Challenge status"
          value={challenge.status}
          onChange={(e) => run(() => challengesApi.setStatus(challenge._id, e.target.value))}
          options={['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CLOSED'].map((s) => ({
            value: s,
            label: label(s),
          }))}
        />
      }
    >
      <Alert>{applications.error}</Alert>
      {applications.data?.applications.length === 0 && (
        <p className="text-sm text-slate-500">No applications yet.</p>
      )}
      <ul className="space-y-3">
        {applications.data?.applications.map((application) => (
          <li
            key={application._id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
          >
            <div className="flex items-start gap-3">
              <Avatar user={application.userId} size="sm" />
              <div>
                <Link
                  to={`/users/${application.userId._id}`}
                  className="font-medium text-slate-900 hover:text-indigo-700"
                >
                  {application.userId.name}
                </Link>
                <p className="text-sm text-slate-600">{application.message || 'No message'}</p>
              </div>
            </div>
            {application.status === 'PENDING' ? (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  loading={busy}
                  onClick={() => respond(application._id, 'ACCEPTED')}
                >
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => respond(application._id, 'REJECTED')}
                >
                  Decline
                </Button>
              </div>
            ) : (
              <StatusBadge status={application.status} />
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ApplyPanel({ challenge, myApplication, busy, run }) {
  const [message, setMessage] = useState('');

  if (myApplication) {
    return (
      <Card title="Your application">
        <div className="flex items-center gap-3">
          <StatusBadge status={myApplication.status} />
          <p className="text-sm text-slate-600">{myApplication.message || 'No message'}</p>
        </div>
        {myApplication.status === 'PENDING' && (
          <Button
            className="mt-3"
            size="sm"
            variant="secondary"
            loading={busy}
            onClick={() =>
              run(() => challengesApi.respondToApplication(myApplication._id, 'WITHDRAWN'))
            }
          >
            Withdraw application
          </Button>
        )}
      </Card>
    );
  }

  if (challenge.status !== 'OPEN') {
    return (
      <Card>
        <p className="text-sm text-slate-600">This challenge is not taking applications.</p>
      </Card>
    );
  }

  return (
    <Card title="Join this challenge">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => challengesApi.apply(challenge._id, { message }));
        }}
        className="space-y-3"
      >
        <textarea
          aria-label="Why you want to join"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Which skills would you bring to the team?"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-200 focus:outline-none"
        />
        <Button type="submit" loading={busy}>
          Apply to join
        </Button>
      </form>
    </Card>
  );
}
