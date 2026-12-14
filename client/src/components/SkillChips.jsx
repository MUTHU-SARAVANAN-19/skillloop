import { X } from 'lucide-react';
import { label } from '../utils/constants';

// A row of skill chips. Offered skills show their level.
// Pass onRemove to show a remove button on each chip.
export default function SkillChips({ skills, tone = 'indigo', onRemove, emptyText = 'None yet' }) {
  if (!skills?.length) return <p className="text-sm text-slate-500">{emptyText}</p>;

  const colors =
    tone === 'emerald' ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700';

  return (
    <ul className="flex flex-wrap gap-2">
      {skills.map((skill) => (
        <li
          key={skill._id}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium ${colors}`}
        >
          {skill.name}
          {skill.proficiencyLevel && (
            <span className="text-xs opacity-75">· {label(skill.proficiencyLevel)}</span>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(skill)}
              className="ml-1 rounded-full p-0.5 hover:bg-white/60"
              aria-label={`Remove ${skill.name}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
