import { MapPin, Star } from 'lucide-react';
import Card from './ui/Card';
import Avatar from './Avatar';
import SkillChips from './SkillChips';
import { label } from '../utils/constants';

// Shows a profile: details, rating, skills offered and wanted.
// Used on "My profile" and on other members' profile pages.
export default function ProfileView({ profile, showEmail = false }) {
  const { user, skills, rating } = profile;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <div className="flex flex-col items-center text-center">
          <Avatar user={user} size="lg" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">{user.name}</h2>
          {showEmail && <p className="text-sm text-slate-500">{user.email}</p>}
          {user.location && (
            <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {user.location}
            </p>
          )}
          <p className="mt-2 flex items-center gap-1 text-sm text-slate-600">
            <Star className="h-4 w-4 text-amber-500" aria-hidden="true" />
            {rating.count > 0
              ? `${rating.average} average from ${rating.count} rating${rating.count === 1 ? '' : 's'}`
              : 'No ratings yet'}
          </p>
        </div>
        <p className="mt-4 text-sm text-slate-700">{user.bio || 'No bio yet.'}</p>

        <h3 className="mt-5 text-sm font-medium text-slate-900">Interests</h3>
        <p className="mt-1 text-sm text-slate-600">
          {user.interests?.length ? user.interests.join(', ') : 'None yet'}
        </p>

        <h3 className="mt-4 text-sm font-medium text-slate-900">Usually available</h3>
        <p className="mt-1 text-sm text-slate-600">
          {user.availability?.length ? user.availability.map(label).join(', ') : 'Not set'}
        </p>
      </Card>

      <div className="space-y-6 lg:col-span-2">
        <Card title="Can teach">
          <SkillChips skills={skills.offers} tone="emerald" emptyText="No skills offered yet." />
        </Card>
        <Card title="Wants to learn">
          <SkillChips skills={skills.wants} emptyText="No skills wanted yet." />
        </Card>
      </div>
    </div>
  );
}
