import { useState } from 'react';
import { usersApi } from '../api';
import { getErrorMessage, getFieldErrors } from '../api/axios';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';

const emptyForm = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function SettingsPage() {
  const [values, setValues] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrors({});
    setMessage({ type: '', text: '' });
    if (values.newPassword !== values.confirmPassword) {
      return setErrors({ confirmPassword: 'Passwords do not match' });
    }

    setSaving(true);
    try {
      await usersApi.changePassword(values);
      setValues(emptyForm);
      setMessage({ type: 'success', text: 'Password changed' });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
      <Card title="Change password">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Alert type={message.type}>{message.text}</Alert>
          <Input
            label="Current password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            value={values.currentPassword}
            onChange={handleChange}
            error={errors.currentPassword}
          />
          <Input
            label="New password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            value={values.newPassword}
            onChange={handleChange}
            error={errors.newPassword}
            hint="8+ characters, with upper and lower case letters and a number"
          />
          <Input
            label="Confirm new password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
          />
          <Button type="submit" loading={saving}>
            Change password
          </Button>
        </form>
      </Card>
    </div>
  );
}
