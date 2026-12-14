import { Link } from 'react-router-dom';
import { usersApi } from '../../api';
import useApi from '../../hooks/useApi';
import PageLoader from '../../components/ui/PageLoader';
import Alert from '../../components/ui/Alert';
import ProfileView from '../../components/ProfileView';

// The logged-in user's own profile.
export default function ProfilePage() {
  const { data, loading, error } = useApi(() => usersApi.myProfile(), []);

  if (loading) return <PageLoader />;
  if (error) return <Alert>{error}</Alert>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">My profile</h1>
        <Link
          to="/profile/edit"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Edit profile and skills
        </Link>
      </div>
      <ProfileView profile={data} showEmail />
    </div>
  );
}
