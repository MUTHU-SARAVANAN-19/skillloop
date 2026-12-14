import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usersApi } from '../../api';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { parseInterests } from '../../utils/validators';
import { AVAILABILITY_SLOTS, label } from '../../utils/constants';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import PageLoader from '../../components/ui/PageLoader';
import SkillManager from '../../components/SkillManager';

export default function EditProfilePage() {
  const { data, loading, error, reload } = useApi(() => usersApi.myProfile(), []);

  if (loading && !data) return <PageLoader />;
  if (error) return <Alert>{error}</Alert>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">Edit profile</h1>
        <Link to="/profile" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
          View my profile
        </Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ProfileForm user={data.user} />
        <SkillManager skills={data.skills} onChange={reload} />
      </div>
    </div>
  );
}

function ProfileForm({ user }) {
  const { updateUser } = useAuth();
  const [values, setValues] = useState({
    name: user.name,
    bio: user.bio,
    location: user.location,
    interests: user.interests.join(', '),
    profileImage: user.profileImage,
    availability: user.availability,
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  function toggleSlot(slot) {
    const availability = values.availability.includes(slot)
      ? values.availability.filter((s) => s !== slot)
      : [...values.availability, slot];
    setValues({ ...values, availability });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage({ type: '', text: '' });
    try {
      const data = await usersApi.updateProfile({
        ...values,
        interests: parseInterests(values.interests),
      });
      updateUser(data.user);
      setMessage({ type: 'success', text: 'Profile saved' });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title="Your details">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Alert type={message.type}>{message.text}</Alert>
        <Input
          label="Full name"
          name="name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
        />
        <Input
          label="Short bio"
          name="bio"
          multiline
          rows={3}
          value={values.bio}
          onChange={handleChange}
          error={errors.bio}
          hint={`${values.bio.length}/300`}
        />
        <Input
          label="Location"
          name="location"
          value={values.location}
          onChange={handleChange}
          error={errors.location}
        />
        <Input
          label="Interests"
          name="interests"
          value={values.interests}
          onChange={handleChange}
          error={errors.interests}
          hint="Separate with commas. Shared interests improve your matches."
        />
        <Input
          label="Profile image URL (optional)"
          name="profileImage"
          type="url"
          value={values.profileImage}
          onChange={handleChange}
          error={errors.profileImage}
        />
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">
            When are you usually free?
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {AVAILABILITY_SLOTS.map((slot) => (
              <label key={slot} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={values.availability.includes(slot)}
                  onChange={() => toggleSlot(slot)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                {label(slot)}
              </label>
            ))}
          </div>
        </fieldset>
        <Button type="submit" loading={saving}>
          Save details
        </Button>
      </form>
    </Card>
  );
}
