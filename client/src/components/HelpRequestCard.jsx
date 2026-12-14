import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import Card from './ui/Card';
import StatusBadge from './ui/StatusBadge';
import { label } from '../utils/constants';

// A short summary of a help request, linking to its detail page.
export default function HelpRequestCard({ helpRequest }) {
  return (
    <Card className="h-full">
      <div className="flex items-start justify-between gap-3">
        <Link
          to={`/help/${helpRequest._id}`}
          className="font-medium text-slate-900 hover:text-indigo-700"
        >
          {helpRequest.title}
        </Link>
        <StatusBadge status={helpRequest.status} />
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-slate-600">{helpRequest.description}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
          {label(helpRequest.category)}
        </span>
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {helpRequest.estimatedMinutes} min · {helpRequest.estimatedMinutes} credits
        </span>
        <span>by {helpRequest.creatorId?.name}</span>
        <span>{new Date(helpRequest.createdAt).toLocaleDateString()}</span>
      </div>
    </Card>
  );
}
