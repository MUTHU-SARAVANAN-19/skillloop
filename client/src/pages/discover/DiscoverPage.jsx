import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { skillsApi, usersApi } from '../../api';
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
import Avatar from '../../components/Avatar';
import SkillChips from '../../components/SkillChips';

const emptyFilters = { q: '', skill: '', type: 'OFFER', category: '' };

// Search members by name and skill.
export default function DiscoverPage() {
  const catalogue = useApi(() => skillsApi.list(), []);
  const [form, setForm] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters); // the filters actually searched
  const [page, setPage] = useState(1);

  const results = useApi(() => {
    // Send only the filters that have a value.
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
    return usersApi.search({ ...params, page, limit: 12 });
  }, [filters, page]);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setFilters(form);
  }

  const skillOptions = (catalogue.data?.skills || []).map((s) => ({ value: s._id, label: s.name }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Discover people</h1>
        <p className="mt-1 text-sm text-slate-600">
          Find members who can teach you, or who want to learn what you know.
        </p>
      </div>

      <Card>
        <form
          onSubmit={handleSearch}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
        >
          <Input
            label="Name"
            name="q"
            value={form.q}
            onChange={handleChange}
            placeholder="Search by name"
          />
          <Select
            label="Skill"
            name="skill"
            value={form.skill}
            onChange={handleChange}
            options={skillOptions}
            placeholder="Any skill"
          />
          <Select
            label="Category"
            name="category"
            value={form.category}
            onChange={handleChange}
            options={SKILL_CATEGORIES.map((c) => ({ value: c, label: label(c) }))}
            placeholder="Any category"
          />
          <Select
            label="Show people who"
            name="type"
            value={form.type}
            onChange={handleChange}
            options={[
              { value: 'OFFER', label: 'Can teach it' },
              { value: 'WANT', label: 'Want to learn it' },
            ]}
          />
          <Button type="submit">Search</Button>
        </form>
      </Card>

      {results.loading && <PageLoader />}
      <Alert>{results.error}</Alert>

      {results.data && !results.loading && (
        <>
          {results.data.items.length === 0 ? (
            <EmptyState title="No members found" text="Try another skill or clear some filters." />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.data.items.map((member) => (
                <li key={member._id}>
                  <MemberCard member={member} />
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={results.data.page}
            totalPages={results.data.totalPages}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}

function MemberCard({ member }) {
  return (
    <Card className="h-full">
      <div className="flex items-center gap-3">
        <Avatar user={member} />
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-900">{member.name}</p>
          {member.location && (
            <p className="flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3 w-3" aria-hidden="true" /> {member.location}
            </p>
          )}
        </div>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-slate-600">{member.bio || 'No bio yet.'}</p>
      <p className="mt-4 mb-1 text-xs font-medium text-slate-500 uppercase">Can teach</p>
      <SkillChips skills={member.skills.offers.slice(0, 4)} tone="emerald" />
      <p className="mt-3 mb-1 text-xs font-medium text-slate-500 uppercase">Wants to learn</p>
      <SkillChips skills={member.skills.wants.slice(0, 4)} />
      <Link
        to={`/users/${member._id}`}
        className="mt-4 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-700"
      >
        View profile
      </Link>
    </Card>
  );
}
