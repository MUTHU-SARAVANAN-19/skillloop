import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { challengesApi } from '../../api';
import useApi from '../../hooks/useApi';
import { SKILL_CATEGORIES, label } from '../../utils/constants';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import PageLoader from '../../components/ui/PageLoader';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import ChallengeCard from '../../components/ChallengeCard';

const tabs = [
  { value: 'browse', label: 'Open challenges', empty: 'No open challenges right now.' },
  { value: 'mine', label: 'Created by me', empty: "You haven't created a challenge yet." },
  { value: 'joined', label: 'Teams I joined', empty: "You haven't joined a team yet." },
];

export default function ChallengesPage() {
  const [view, setView] = useState('browse');
  const [form, setForm] = useState({ q: '', category: '' });
  const [filters, setFilters] = useState({ q: '', category: '' });
  const [page, setPage] = useState(1);

  const { data, loading, error } = useApi(() => {
    const params = { view, page, limit: 10 };
    if (filters.q) params.q = filters.q;
    if (filters.category) params.category = filters.category;
    return challengesApi.list(params);
  }, [view, filters, page]);

  const currentTab = tabs.find((t) => t.value === view);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">ChallengeConnect</h1>
          <p className="mt-1 text-sm text-slate-600">Solve real problems as a team.</p>
        </div>
        <Link
          to="/challenges/new"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Post a challenge
        </Link>
      </div>

      <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            role="tab"
            aria-selected={view === tab.value}
            onClick={() => {
              setView(tab.value);
              setPage(1);
            }}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
              view === tab.value
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setFilters(form);
          }}
          className="grid gap-3 sm:grid-cols-3 sm:items-end"
        >
          <Input
            label="Search"
            name="q"
            value={form.q}
            onChange={(e) => setForm({ ...form, q: e.target.value })}
            placeholder="Search by title"
          />
          <Select
            label="Category"
            name="category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            options={SKILL_CATEGORIES.map((c) => ({ value: c, label: label(c) }))}
            placeholder="Any category"
          />
          <Button type="submit">Search</Button>
        </form>
      </Card>

      {loading && !data && <PageLoader />}
      <Alert>{error}</Alert>
      {data && data.items.length === 0 && <EmptyState title={currentTab.empty} />}
      {data && (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.items.map((challenge) => (
            <li key={challenge._id}>
              <ChallengeCard challenge={challenge} />
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  );
}
