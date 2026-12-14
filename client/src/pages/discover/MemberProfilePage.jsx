import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { exchangesApi, usersApi } from '../../api';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import PageLoader from '../../components/ui/PageLoader';
import ProfileView from '../../components/ProfileView';

// Another member's profile, with a form to request a skill exchange.
export default function MemberProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const member = useApi(() => usersApi.getById(id), [id]);
  const me = useApi(() => usersApi.myProfile(), []);

  if (id === user._id) return <Navigate to="/profile" replace />;
  if (member.loading || me.loading) return <PageLoader />;
  if (member.error) return <Alert>{member.error}</Alert>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">{member.data.user.name}</h1>
      <ProfileView profile={member.data} />
      <ExchangeRequestForm member={member.data} mySkills={me.data?.skills} />
    </div>
  );
}

function ExchangeRequestForm({ member, mySkills }) {
  const theyTeach = member.skills.offers;
  const iTeach = mySkills?.offers || [];
  // Suggest a mutual exchange: a skill I teach that they want to learn.
  const theyWantIds = member.skills.wants.map((s) => s.skillId);
  const mutualSkill = iTeach.find((s) => theyWantIds.includes(s.skillId));
  const [values, setValues] = useState({
    requestedSkill: theyTeach[0]?.skillId || '',
    offeredSkill: mutualSkill?.skillId || '',
    proposedDuration: 60,
    message: '',
  });
  const [status, setStatus] = useState({ type: '', text: '' });
  const [sending, setSending] = useState(false);

  if (theyTeach.length === 0) {
    return (
      <Card title="Request a skill exchange">
        <p className="text-sm text-slate-600">
          {member.user.name} hasn't listed any skills to teach yet.
        </p>
      </Card>
    );
  }

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setStatus({ type: '', text: '' });
    try {
      await exchangesApi.create({
        receiverId: member.user._id,
        requestedSkill: values.requestedSkill,
        offeredSkill: values.offeredSkill || null,
        proposedDuration: Number(values.proposedDuration),
        message: values.message,
      });
      setStatus({
        type: 'success',
        text: 'Request sent! You can follow it on the Exchanges page.',
      });
      setValues({ ...values, message: '' });
    } catch (err) {
      setStatus({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSending(false);
    }
  }

  return (
    <Card title="Request a skill exchange">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Alert type={status.type}>{status.text}</Alert>
        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="I want to learn"
            name="requestedSkill"
            value={values.requestedSkill}
            onChange={handleChange}
            options={theyTeach.map((s) => ({ value: s.skillId, label: s.name }))}
          />
          <Select
            label="In return I can teach"
            name="offeredSkill"
            value={values.offeredSkill}
            onChange={handleChange}
            options={iTeach.map((s) => ({ value: s.skillId, label: s.name }))}
            placeholder="Nothing (one-way learning)"
          />
          <Select
            label="Session length"
            name="proposedDuration"
            value={values.proposedDuration}
            onChange={handleChange}
            options={[30, 60, 90, 120].map((m) => ({ value: m, label: `${m} minutes` }))}
          />
        </div>
        <Input
          label="Message"
          name="message"
          multiline
          rows={3}
          value={values.message}
          onChange={handleChange}
          placeholder="Say hello and suggest when you could meet."
        />
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" loading={sending}>
            Send request
          </Button>
          {status.type === 'success' && (
            <Link
              to="/exchanges"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              Go to Exchanges
            </Link>
          )}
        </div>
      </form>
    </Card>
  );
}
