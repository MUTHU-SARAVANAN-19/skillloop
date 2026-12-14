import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { challengesApi, skillsApi } from '../../api';
import { getErrorMessage, getFieldErrors } from '../../api/axios';
import useApi from '../../hooks/useApi';
import { SKILL_CATEGORIES, label } from '../../utils/constants';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';

function validate(values) {
  const errors = {};
  if (values.title.trim().length < 5) errors.title = 'Title must be at least 5 characters';
  if (values.description.trim().length < 30) {
    errors.description = 'Describe the problem in at least 30 characters';
  }
  if (values.requiredSkills.length === 0) errors.requiredSkills = 'Choose at least one skill';
  if (!values.category) errors.category = 'Choose a category';
  return errors;
}

export default function CreateChallengePage() {
  const navigate = useNavigate();
  const catalogue = useApi(() => skillsApi.list(), []);
  const [values, setValues] = useState({
    title: '',
    description: '',
    expectedOutcomes: '',
    category: '',
    maxTeamSize: 5,
    requiredSkills: [], // skill ids
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const skills = catalogue.data?.skills || [];
  const skillName = (id) => skills.find((s) => s._id === id)?.name;

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  function addSkill(event) {
    const id = event.target.value;
    if (id && !values.requiredSkills.includes(id) && values.requiredSkills.length < 10) {
      setValues({ ...values, requiredSkills: [...values.requiredSkills, id] });
    }
  }

  function removeSkill(id) {
    setValues({ ...values, requiredSkills: values.requiredSkills.filter((s) => s !== id) });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const clientErrors = validate(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSaving(true);
    try {
      const data = await challengesApi.create({
        ...values,
        maxTeamSize: Number(values.maxTeamSize),
      });
      navigate(`/challenges/${data.challenge._id}`);
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Post a challenge</h1>
      <Card>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Alert>{formError || catalogue.error}</Alert>
          <Input
            label="Title"
            name="title"
            value={values.title}
            onChange={handleChange}
            error={errors.title}
            placeholder="e.g. Connect surplus food donors with NGOs"
          />
          <Input
            label="Problem description"
            name="description"
            multiline
            rows={5}
            value={values.description}
            onChange={handleChange}
            error={errors.description}
          />
          <Input
            label="Expected outcomes"
            name="expectedOutcomes"
            multiline
            rows={3}
            value={values.expectedOutcomes}
            onChange={handleChange}
            placeholder="What should the team deliver?"
          />

          <div>
            <Select
              label="Required skills"
              name="requiredSkills"
              value=""
              onChange={addSkill}
              error={errors.requiredSkills}
              options={skills
                .filter((s) => !values.requiredSkills.includes(s._id))
                .map((s) => ({ value: s._id, label: s.name }))}
              placeholder="Add a skill..."
            />
            <ul className="mt-2 flex flex-wrap gap-2">
              {values.requiredSkills.map((id) => (
                <li
                  key={id}
                  className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-sm font-medium text-violet-700"
                >
                  {skillName(id)}
                  <button
                    type="button"
                    onClick={() => removeSkill(id)}
                    aria-label={`Remove ${skillName(id)}`}
                    className="rounded-full p-0.5 hover:bg-white/60"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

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
              label="Maximum team size (including you)"
              name="maxTeamSize"
              value={values.maxTeamSize}
              onChange={handleChange}
              options={[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({
                value: n,
                label: `${n} people`,
              }))}
            />
          </div>
          <Button type="submit" loading={saving}>
            Post challenge
          </Button>
        </form>
      </Card>
    </div>
  );
}
