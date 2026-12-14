import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import { parseInterests, validateRegister } from '../../utils/validators';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Alert from '../../components/ui/Alert';
import { AuthCard } from './LoginPage';

const emptyForm = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  bio: '',
  location: '',
  interests: '',
};

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const clientErrors = validateRegister(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        ...values,
        interests: parseInterests(values.interests),
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Join SkillLoop"
      subtitle="You start with 60 credits, one hour of community help."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Alert>{formError}</Alert>
        <Input
          label="Full name"
          name="name"
          autoComplete="name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
        />
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
            hint="8+ characters, with upper and lower case letters and a number"
          />
          <Input
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
          />
        </div>
        <Input
          label="Short bio"
          name="bio"
          multiline
          rows={3}
          value={values.bio}
          onChange={handleChange}
          error={errors.bio}
          hint={`${values.bio.length}/300`}
          placeholder="What do you know, and what do you want to learn?"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Location (optional)"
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
            hint="Separate with commas, e.g. web, design"
          />
        </div>
        <Button type="submit" loading={submitting} className="w-full">
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        Already a member?{' '}
        <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
