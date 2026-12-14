import { Loader2 } from 'lucide-react';

// Full-area spinner shown while a page loads its data.
export default function PageLoader({ label = 'Loading...' }) {
  return (
    <div
      className="flex min-h-[40vh] items-center justify-center gap-2 text-slate-500"
      role="status"
    >
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
