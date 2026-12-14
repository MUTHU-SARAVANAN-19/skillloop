import { Link } from 'react-router-dom';
import { Repeat } from 'lucide-react';

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2 font-semibold text-slate-900">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
        <Repeat className="h-4 w-4" aria-hidden="true" />
      </span>
      SkillLoop
    </Link>
  );
}
