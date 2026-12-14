import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { challengesApi } from '../../api';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { label } from '../../utils/constants';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import PageLoader from '../../components/ui/PageLoader';
import Avatar from '../../components/Avatar';

const COLUMNS = ['TODO', 'IN_PROGRESS', 'DONE'];

export default function TeamPage() {
  const { id } = useParams(); // challenge id
  const { user } = useAuth();
  const teamData = useApi(() => challengesApi.team(id), [id]);
  const teamId = teamData.data?.team._id;
  const tasksData = useApi(
    () => (teamId ? challengesApi.tasks(teamId) : Promise.resolve(null)),
    [teamId],
  );
  const [actionError, setActionError] = useState('');

  if (teamData.loading) return <PageLoader />;
  if (teamData.error) return <Alert>{teamData.error}</Alert>;

  const { team } = teamData.data;
  const isOwner = team.members.some((m) => m.userId._id === user._id && m.role === 'OWNER');
  const tasks = tasksData.data?.tasks || [];
  const doneCount = tasks.filter((t) => t.status === 'DONE').length;
  const progress = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  async function run(action) {
    setActionError('');
    try {
      await action();
      tasksData.reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <Link
        to={`/challenges/${id}`}
        className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
      >
        ← Back to challenge
      </Link>
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{team.challengeId.title}</h1>
        <p className="mt-1 text-sm text-slate-600">Team dashboard</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Members">
          <ul className="space-y-3">
            {team.members.map((member) => (
              <li key={member.userId._id} className="flex items-center gap-2 text-sm">
                <Avatar user={member.userId} size="sm" />
                <span className="font-medium text-slate-900">{member.userId.name}</span>
                <span className="text-xs text-slate-500">{label(member.role)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Progress" className="lg:col-span-2">
          <p className="text-sm text-slate-600">
            {doneCount} of {tasks.length} tasks done
          </p>
          <div
            className="mt-3 h-3 rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-3 rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
          </div>
          {isOwner && <NewTaskForm teamId={team._id} members={team.members} run={run} />}
        </Card>
      </div>

      <Alert>{actionError || tasksData.error}</Alert>

      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((column) => (
          <section key={column} className="rounded-xl bg-slate-100 p-3">
            <h2 className="mb-3 px-1 text-sm font-semibold text-slate-700">
              {label(column)} ({tasks.filter((t) => t.status === column).length})
            </h2>
            <ul className="space-y-3">
              {tasks
                .filter((task) => task.status === column)
                .map((task) => (
                  <li key={task._id}>
                    <TaskCard task={task} isOwner={isOwner} userId={user._id} run={run} />
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function TaskCard({ task, isOwner, userId, run }) {
  const canMove = isOwner || task.assignedTo?._id === userId;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-slate-900">{task.title}</p>
        {isOwner && (
          <button
            type="button"
            onClick={() => run(() => challengesApi.deleteTask(task._id))}
            aria-label={`Delete task ${task.title}`}
            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
      {task.description && <p className="mt-1 text-xs text-slate-600">{task.description}</p>}
      <p className="mt-2 text-xs text-slate-500">
        {task.assignedTo ? `Assigned to ${task.assignedTo.name}` : 'Unassigned'}
        {task.deadline && ` · due ${new Date(task.deadline).toLocaleDateString()}`}
      </p>
      {canMove && (
        <Select
          name={`status-${task._id}`}
          aria-label="Task status"
          className="mt-2"
          value={task.status}
          onChange={(e) =>
            run(() => challengesApi.updateTask(task._id, { status: e.target.value }))
          }
          options={COLUMNS.map((s) => ({ value: s, label: label(s) }))}
        />
      )}
    </div>
  );
}

function NewTaskForm({ teamId, members, run }) {
  const empty = { title: '', description: '', assignedTo: '', deadline: '' };
  const [values, setValues] = useState(empty);

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  function handleSubmit(event) {
    event.preventDefault();
    run(async () => {
      await challengesApi.createTask(teamId, {
        title: values.title,
        description: values.description,
        assignedTo: values.assignedTo || null,
        deadline: values.deadline || null,
      });
      setValues(empty);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
      <p className="text-sm font-medium text-slate-900">Add a task</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Title"
          name="title"
          value={values.title}
          onChange={handleChange}
          required
          minLength={3}
        />
        <Select
          label="Assign to"
          name="assignedTo"
          value={values.assignedTo}
          onChange={handleChange}
          options={members.map((m) => ({ value: m.userId._id, label: m.userId.name }))}
          placeholder="Unassigned"
        />
        <Input
          label="Description (optional)"
          name="description"
          value={values.description}
          onChange={handleChange}
        />
        <Input
          label="Deadline (optional)"
          name="deadline"
          type="date"
          value={values.deadline}
          onChange={handleChange}
        />
      </div>
      <Button type="submit">Add task</Button>
    </form>
  );
}
