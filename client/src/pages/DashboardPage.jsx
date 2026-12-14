import { Link } from 'react-router-dom';
import { Coins, Repeat } from 'lucide-react';
import {
  challengesApi,
  exchangesApi,
  helpApi,
  matchesApi,
  notificationsApi,
  usersApi,
  walletApi,
} from '../api';
import { useAuth } from '../context/AuthContext';
import useApi from '../hooks/useApi';
import Card from '../components/ui/Card';
import Alert from '../components/ui/Alert';
import Avatar from '../components/Avatar';
import SkillChips from '../components/SkillChips';
import HelpRequestCard from '../components/HelpRequestCard';
import MatchCard from '../components/MatchCard';

// The dashboard shows real data only. More widgets are added as modules are built.
export default function DashboardPage() {
  const { user } = useAuth();
  const wallet = useApi(() => walletApi.get(), []);
  const profile = useApi(() => usersApi.myProfile(), []);
  // We only need the totals here, so ask for one item per list.
  const waiting = useApi(
    () => exchangesApi.list({ box: 'received', status: 'PENDING', limit: 1 }),
    [],
  );
  const active = useApi(() => exchangesApi.list({ status: 'ACCEPTED', limit: 1 }), []);
  const done = useApi(() => exchangesApi.list({ status: 'COMPLETED', limit: 1 }), []);
  const openHelp = useApi(() => helpApi.list({ view: 'browse', limit: 4 }), []);
  const teams = useApi(() => challengesApi.myTeams(), []);
  const matches = useApi(() => matchesApi.people({ limit: 3 }), []);
  const challengeMatches = useApi(() => matchesApi.challenges({ limit: 3 }), []);
  const notifications = useApi(() => notificationsApi.list({ limit: 5 }), []);

  const skills = profile.data?.skills;
  const hasNoSkills = skills && skills.offers.length === 0 && skills.wants.length === 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Welcome, {user.name.split(' ')[0]}
        </h1>
        <p className="mt-1 text-sm text-slate-600">Here's your SkillLoop at a glance.</p>
      </div>

      {hasNoSkills && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">
          Add the skills you can teach and want to learn, so others can find you.{' '}
          <Link to="/profile/edit" className="font-semibold underline">
            Add skills
          </Link>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        <Card
          title="Your profile"
          className="md:col-span-2"
          action={
            <Link
              to="/profile/edit"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              Edit
            </Link>
          }
        >
          <div className="flex items-start gap-4">
            <Avatar user={user} size="lg" />
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <p className="font-medium text-slate-900">{user.name}</p>
                <p className="text-sm text-slate-600">{user.bio || 'No bio yet.'}</p>
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-slate-500 uppercase">Can teach</p>
                <SkillChips skills={skills?.offers} tone="emerald" />
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-slate-500 uppercase">Wants to learn</p>
                <SkillChips skills={skills?.wants} />
              </div>
            </div>
          </div>
        </Card>

        <Card title="Credit balance">
          <Alert>{wallet.error}</Alert>
          {wallet.data && (
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <Coins className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-3xl font-bold text-slate-900">{wallet.data.wallet.balance}</p>
                <p className="text-sm text-slate-500">
                  credits ({wallet.data.wallet.balance} minutes of help)
                </p>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card
        title="Recommended people"
        action={
          <Link
            to="/recommendations"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            All matches
          </Link>
        }
      >
        <Alert>{matches.error}</Alert>
        {matches.data?.items.length === 0 && (
          <p className="text-sm text-slate-500">
            {matches.data.needsSkills
              ? 'Add skills to your profile to get matches.'
              : 'No matches yet.'}
          </p>
        )}
        <ul className="grid gap-4 md:grid-cols-3">
          {matches.data?.items.map((match) => (
            <li key={match.user._id}>
              <MatchCard match={match} compact />
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Recommended challenges">
          {challengeMatches.data?.items.length === 0 && (
            <p className="text-sm text-slate-500">No matching challenges right now.</p>
          )}
          <ul className="divide-y divide-slate-100">
            {challengeMatches.data?.items.map(({ challenge, score, matchedSkills }) => (
              <li key={challenge._id} className="flex items-center justify-between gap-3 py-2">
                <div>
                  <Link
                    to={`/challenges/${challenge._id}`}
                    className="text-sm font-medium text-slate-900 hover:text-indigo-700"
                  >
                    {challenge.title}
                  </Link>
                  <p className="text-xs text-slate-500">You bring {matchedSkills.join(', ')}</p>
                </div>
                <span className="text-sm font-semibold text-indigo-600">{score}%</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card
          title="Recent notifications"
          action={
            <Link
              to="/notifications"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              See all
            </Link>
          }
        >
          {notifications.data?.items.length === 0 && (
            <p className="text-sm text-slate-500">Nothing new.</p>
          )}
          <ul className="divide-y divide-slate-100">
            {notifications.data?.items.map((n) => (
              <li key={n._id} className="py-2 text-sm">
                <Link
                  to={n.link || '/notifications'}
                  className={n.isRead ? 'text-slate-600' : 'font-medium text-slate-900'}
                >
                  {n.message}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card
        title="Skill exchange activity"
        action={
          <Link
            to="/exchanges"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Open exchanges
          </Link>
        }
      >
        <dl className="grid grid-cols-3 gap-4 text-center">
          <Stat label="Waiting for your reply" value={waiting.data?.total} />
          <Stat label="In progress" value={active.data?.total} />
          <Stat label="Completed" value={done.data?.total} />
        </dl>
        {waiting.data?.total === 0 && active.data?.total === 0 && done.data?.total === 0 && (
          <p className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Repeat className="h-4 w-4" aria-hidden="true" />
            No exchanges yet.{' '}
            <Link to="/discover" className="font-medium text-indigo-600">
              Find someone to learn from
            </Link>
          </p>
        )}
      </Card>
      <Card
        title="Active projects"
        action={
          <Link
            to="/challenges"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Browse challenges
          </Link>
        }
      >
        <Alert>{teams.error}</Alert>
        {teams.data?.teams.length === 0 && (
          <p className="text-sm text-slate-500">You are not in any team yet.</p>
        )}
        <ul className="divide-y divide-slate-100">
          {teams.data?.teams
            .filter((team) => team.challengeId)
            .map((team) => (
              <li key={team._id} className="flex items-center justify-between gap-3 py-2">
                <Link
                  to={`/challenges/${team.challengeId._id}/team`}
                  className="text-sm font-medium text-slate-900 hover:text-indigo-700"
                >
                  {team.challengeId.title}
                </Link>
                <span className="text-xs text-slate-500">{team.members.length} members</span>
              </li>
            ))}
        </ul>
      </Card>

      <Card
        title="People who need help"
        action={
          <Link to="/help" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
            See all
          </Link>
        }
      >
        <Alert>{openHelp.error}</Alert>
        {openHelp.data?.items.length === 0 && (
          <p className="text-sm text-slate-500">No open help requests right now.</p>
        )}
        <ul className="grid gap-4 md:grid-cols-2">
          {openHelp.data?.items.map((helpRequest) => (
            <li key={helpRequest._id}>
              <HelpRequestCard helpRequest={helpRequest} />
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <dd className="text-2xl font-bold text-slate-900">{value ?? '–'}</dd>
      <dt className="text-xs text-slate-500">{label}</dt>
    </div>
  );
}
