import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import Card from './ui/Card';
import StatusBadge from './ui/StatusBadge';
import { label } from '../utils/constants';

// A short summary of a challenge, linking to its detail page.
export default function ChallengeCard({ challenge }) {
  return (
    <Card className="h-full">
      <div className="flex items-start justify-between gap-3">
        <Link
          to={`/challenges/${challenge._id}`}
          className="font-medium text-slate-900 hover:text-indigo-700"
        >
          {challenge.title}
        </Link>
        <StatusBadge status={challenge.status} />
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-slate-600">{challenge.description}</p>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Required skills">
        {challenge.requiredSkills.map((skill) => (
          <li
            key={skill._id}
            className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700"
          >
            {skill.name}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        <span>{label(challenge.category)}</span>
        <span className="flex items-center gap-1">
          <Users className="h-3.5 w-3.5" aria-hidden="true" /> Team of up to {challenge.maxTeamSize}
        </span>
        <span>by {challenge.creatorId?.name}</span>
      </div>
    </Card>
  );
}
