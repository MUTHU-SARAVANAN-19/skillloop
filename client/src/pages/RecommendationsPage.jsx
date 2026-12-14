import { useState } from 'react';
import { Link } from 'react-router-dom';
import { matchesApi } from '../api';
import useApi from '../hooks/useApi';
import Card from '../components/ui/Card';
import Alert from '../components/ui/Alert';
import PageLoader from '../components/ui/PageLoader';
import EmptyState from '../components/ui/EmptyState';
import MatchCard from '../components/MatchCard';
import StatusBadge from '../components/ui/StatusBadge';

export default function RecommendationsPage() {
  const [tab, setTab] = useState('people');
  const people = useApi(() => matchesApi.people(), []);
  const challenges = useApi(() => matchesApi.challenges(), []);
  const current = tab === 'people' ? people : challenges;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">SmartMatch</h1>
        <p className="mt-1 text-sm text-slate-600">
          Ranked with simple, transparent rules (not AI): Match = 60% skills + 25% shared interests
          + 15% overlapping availability.
        </p>
      </div>

      <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="tablist">
        {[
          ['people', 'People'],
          ['challenges', 'Challenges'],
        ].map(([value, text]) => (
          <button
            key={value}
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
              tab === value
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {text}
          </button>
        ))}
      </div>

      {current.loading && <PageLoader />}
      <Alert>{current.error}</Alert>

      {current.data?.needsSkills && (
        <EmptyState
          title="Add your skills to get matches"
          text="SmartMatch compares the skills you offer and want with other members."
          action={
            <Link to="/profile/edit" className="font-medium text-indigo-600 hover:text-indigo-700">
              Add skills
            </Link>
          }
        />
      )}
      {current.data && !current.data.needsSkills && current.data.items.length === 0 && (
        <EmptyState title="No matches yet" text="As more members join, matches will appear here." />
      )}

      {tab === 'people' && people.data && (
        <ul className="grid gap-4 md:grid-cols-2">
          {people.data.items.map((match) => (
            <li key={match.user._id}>
              <MatchCard match={match} />
            </li>
          ))}
        </ul>
      )}

      {tab === 'challenges' && challenges.data && (
        <ul className="grid gap-4 md:grid-cols-2">
          {challenges.data.items.map((match) => (
            <li key={match.challenge._id}>
              <ChallengeMatchCard match={match} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ChallengeMatchCard({ match }) {
  const { challenge, score, matchedSkills, missingSkills } = match;
  return (
    <Card className="h-full">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link
            to={`/challenges/${challenge._id}`}
            className="font-medium text-slate-900 hover:text-indigo-700"
          >
            {challenge.title}
          </Link>
          <div className="mt-1">
            <StatusBadge status={challenge.status} />
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-indigo-600">{score}%</p>
          <p className="text-xs text-slate-500">skill coverage</p>
        </div>
      </div>
      <p className="mt-3 text-sm text-slate-700">
        <span className="font-medium">You bring:</span> {matchedSkills.join(', ')}
      </p>
      {missingSkills.length > 0 && (
        <p className="mt-1 text-sm text-slate-500">
          <span className="font-medium">Others needed:</span> {missingSkills.join(', ')}
        </p>
      )}
    </Card>
  );
}
