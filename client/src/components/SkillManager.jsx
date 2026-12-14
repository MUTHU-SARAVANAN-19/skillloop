import { useState } from 'react';
import { skillsApi } from '../api';
import { getErrorMessage } from '../api/axios';
import useApi from '../hooks/useApi';
import { PROFICIENCY_LEVELS, SKILL_CATEGORIES, label } from '../utils/constants';
import Card from './ui/Card';
import Select from './ui/Select';
import Input from './ui/Input';
import Button from './ui/Button';
import Alert from './ui/Alert';
import SkillChips from './SkillChips';

// Add and remove the skills you offer and want. Calls onChange after every change.
export default function SkillManager({ skills, onChange }) {
  const catalogue = useApi(() => skillsApi.list(), []);
  const [form, setForm] = useState({
    type: 'OFFER',
    skillId: '',
    proficiencyLevel: 'INTERMEDIATE',
  });
  const [newSkill, setNewSkill] = useState({ name: '', category: 'PROGRAMMING' });
  const [showNewSkill, setShowNewSkill] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const skillOptions = (catalogue.data?.skills || []).map((skill) => ({
    value: skill._id,
    label: `${skill.name} (${label(skill.category)})`,
  }));

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function addSkill(event) {
    event.preventDefault();
    if (!form.skillId) return setError('Choose a skill first');
    run(async () => {
      await skillsApi.addToProfile({
        skillId: form.skillId,
        type: form.type,
        proficiencyLevel: form.type === 'OFFER' ? form.proficiencyLevel : undefined,
      });
      setForm({ ...form, skillId: '' });
      onChange();
    });
  }

  function createSkill() {
    if (!newSkill.name.trim()) return setError('Enter the new skill name');
    run(async () => {
      const data = await skillsApi.create(newSkill);
      catalogue.reload();
      setForm({ ...form, skillId: data.skill._id }); // select the new skill
      setNewSkill({ name: '', category: 'PROGRAMMING' });
      setShowNewSkill(false);
    });
  }

  function removeSkill(skill) {
    run(async () => {
      await skillsApi.removeFromProfile(skill._id);
      onChange();
    });
  }

  return (
    <Card title="Your skills">
      <div className="space-y-5">
        <Alert>{error || catalogue.error}</Alert>

        <div>
          <h3 className="mb-2 text-sm font-medium text-slate-900">I can teach</h3>
          <SkillChips skills={skills.offers} tone="emerald" onRemove={removeSkill} />
        </div>
        <div>
          <h3 className="mb-2 text-sm font-medium text-slate-900">I want to learn</h3>
          <SkillChips skills={skills.wants} onRemove={removeSkill} />
        </div>

        <form onSubmit={addSkill} className="space-y-3 rounded-lg bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-900">Add a skill</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="List it as"
              name="type"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              options={[
                { value: 'OFFER', label: 'I can teach this' },
                { value: 'WANT', label: 'I want to learn this' },
              ]}
            />
            {form.type === 'OFFER' && (
              <Select
                label="My level"
                name="proficiencyLevel"
                value={form.proficiencyLevel}
                onChange={(e) => setForm({ ...form, proficiencyLevel: e.target.value })}
                options={PROFICIENCY_LEVELS.map((level) => ({ value: level, label: label(level) }))}
              />
            )}
          </div>
          <Select
            label="Skill"
            name="skillId"
            value={form.skillId}
            onChange={(e) => setForm({ ...form, skillId: e.target.value })}
            options={skillOptions}
            placeholder={catalogue.loading ? 'Loading skills...' : 'Choose a skill'}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" loading={busy}>
              Add skill
            </Button>
            <button
              type="button"
              onClick={() => setShowNewSkill(!showNewSkill)}
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              Can't find it? Add a new skill
            </button>
          </div>
        </form>

        {showNewSkill && (
          <div className="space-y-3 rounded-lg border border-slate-200 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="New skill name"
                name="newSkillName"
                value={newSkill.name}
                onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
              />
              <Select
                label="Category"
                name="newSkillCategory"
                value={newSkill.category}
                onChange={(e) => setNewSkill({ ...newSkill, category: e.target.value })}
                options={SKILL_CATEGORIES.map((c) => ({ value: c, label: label(c) }))}
              />
            </div>
            <Button type="button" variant="secondary" loading={busy} onClick={createSkill}>
              Add to catalogue
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
