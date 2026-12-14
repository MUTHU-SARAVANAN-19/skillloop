import { Link } from 'react-router-dom';
import { Repeat } from 'lucide-react';
import Card from './ui/Card';
import Avatar from './Avatar';

// One recommended person: score, the three parts of the score, and the reasons.
export default function MatchCard({ match, compact = false }) {
  const { user, score, breakdown, mutual, reasons } = match;

  return (
    <Card className="h-full">
      <div className="flex items-start justify-between gap-3">
        <Link to={`/users/${user._id}`} className="flex items-center gap-3">
          <Avatar user={user} />
          <div>
            <p className="font-medium text-slate-900">{user.name}</p>
            {mutual && (
              <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                <Repeat className="h-3 w-3" aria-hidden="true" /> Mutual exchange
              </span>
            )}
          </div>
        </Link>
        <div className="text-right">
          <p className="text-2xl font-bold text-indigo-600">{score}%</p>
          <p className="text-xs text-slate-500">match</p>
        </div>
      </div>

      {!compact && (
        <div className="mt-4 space-y-2">
          <ScoreBar label="Skills (60%)" value={breakdown.skill} />
          <ScoreBar label="Interests (25%)" value={breakdown.interest} />
          <ScoreBar label="Availability (15%)" value={breakdown.availability} />
        </div>
      )}

      <ul className="mt-4 space-y-1 text-sm text-slate-700">
        {reasons.slice(0, compact ? 2 : 6).map((reason) => (
          <li key={reason}>• {reason}</li>
        ))}
      </ul>
    </Card>
  );
}

function ScoreBar({ label, value }) {
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-500">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-slate-100">
        <div className="h-1.5 rounded-full bg-indigo-500" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
