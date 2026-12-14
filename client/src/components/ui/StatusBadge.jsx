import { label } from '../../utils/constants';

// One colour per status, so a status looks the same on every page.
const colors = {
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  OPEN: 'bg-sky-50 text-sky-700 ring-sky-200',
  ACCEPTED: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  AWAITING_CONFIRMATION: 'bg-violet-50 text-violet-700 ring-violet-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  DONE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 ring-rose-200',
  CANCELLED: 'bg-slate-100 text-slate-600 ring-slate-200',
  WITHDRAWN: 'bg-slate-100 text-slate-600 ring-slate-200',
  CLOSED: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        colors[status] || colors.CLOSED
      }`}
    >
      {label(status)}
    </span>
  );
}
