import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { helpApi, walletApi } from '../../api';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import useApi from '../../hooks/useApi';
import { SKILL_CATEGORIES, label } from '../../utils/constants';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';

const MINUTE_OPTIONS = [10, 15, 20, 30, 45, 60, 90, 120, 180, 240];

function validate(values) {
  const errors = {};
  if (values.title.trim().length < 5) errors.title = 'Title must be at least 5 characters';
  if (values.description.trim().length < 20) {
    errors.description = 'Describe the problem in at least 20 characters';
  }
  if (!values.category) errors.category = 'Choose a category';
  return errors;
}

export default function CreateHelpRequestPage() {
  const navigate = useNavigate();
  const wallet = useApi(() => walletApi.get(), []);
  const [values, setValues] = useState({
    title: '',
    description: '',
    category: '',
    estimatedMinutes: 30,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const balance = wallet.data?.wallet.balance;
  const cost = Number(values.estimatedMinutes);
  const notEnough = balance !== undefined && cost > balance;

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const clientErrors = validate(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSaving(true);
    try {
      const data = await helpApi.create({ ...values, estimatedMinutes: cost });
      navigate(`/help/${data.helpRequest._id}`);
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Ask for help</h1>
      <Card>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Alert>{formError}</Alert>
          <Input
            label="Title"
            name="title"
            value={values.title}
            onChange={handleChange}
            error={errors.title}
            placeholder="e.g. Debug my Java program"
          />
          <Input
            label="What do you need help with?"
            name="description"
            multiline
            rows={5}
            value={values.description}
            onChange={handleChange}
            error={errors.description}
            hint={`${values.description.length}/2000`}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              name="category"
              value={values.category}
              onChange={handleChange}
              error={errors.category}
              options={SKILL_CATEGORIES.map((c) => ({ value: c, label: label(c) }))}
              placeholder="Choose a category"
            />
            <Select
              label="Estimated time"
              name="estimatedMinutes"
              value={values.estimatedMinutes}
              onChange={handleChange}
              error={errors.estimatedMinutes}
              options={MINUTE_OPTIONS.map((m) => ({ value: m, label: `${m} minutes` }))}
            />
          </div>

          <div
            className={`rounded-lg p-3 text-sm ${notEnough ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800'}`}
          >
            This request will hold <strong>{cost} credits</strong> from your balance
            {balance !== undefined && <> of {balance}</>}. They go to your helper when you confirm
            the help, or come back to you if you cancel.
            {notEnough && ' You do not have enough credits. Help others to earn more.'}
          </div>

          <Button type="submit" loading={saving} disabled={notEnough}>
            Post request
          </Button>
        </form>
      </Card>
    </div>
  );
}
