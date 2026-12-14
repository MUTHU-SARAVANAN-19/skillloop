import { useState } from 'react';
import { postsApi } from '../../api';
import { getErrorMessage } from '../../api/axios';
import useApi from '../../hooks/useApi';
import { POST_TYPES, label } from '../../utils/constants';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import PageLoader from '../../components/ui/PageLoader';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import PostCard from './PostCard';

export default function CommunityPage() {
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const feed = useApi(
    () => postsApi.list({ page, limit: 10, ...(type && { type }) }),
    [type, page],
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Community</h1>
        <p className="mt-1 text-sm text-slate-600">Share what you learned and ask questions.</p>
      </div>

      <Composer onPosted={feed.reload} />

      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold text-slate-900">Recent posts</h2>
        <Select
          name="type"
          aria-label="Filter by type"
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          options={POST_TYPES.map((t) => ({ value: t, label: label(t) }))}
          placeholder="All posts"
        />
      </div>

      {feed.loading && !feed.data && <PageLoader />}
      <Alert>{feed.error}</Alert>
      {feed.data?.items.length === 0 && (
        <EmptyState title="No posts yet" text="Be the first to share something." />
      )}
      <ul className="space-y-4">
        {feed.data?.items.map((post) => (
          <li key={post._id}>
            <PostCard post={post} onChange={feed.reload} />
          </li>
        ))}
      </ul>
      {feed.data && (
        <Pagination page={feed.data.page} totalPages={feed.data.totalPages} onChange={setPage} />
      )}
    </div>
  );
}

function Composer({ onPosted }) {
  const [content, setContent] = useState('');
  const [type, setType] = useState('GENERAL');
  const [error, setError] = useState('');
  const [posting, setPosting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!content.trim()) return setError('Write something first');
    setPosting(true);
    setError('');
    try {
      await postsApi.create({ content, type });
      setContent('');
      onPosted();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPosting(false);
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-3">
        <Alert>{error}</Alert>
        <textarea
          aria-label="Write a post"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={2000}
          rows={3}
          placeholder="Share something you learned, or ask the community a question..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-200 focus:outline-none"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Select
            name="postType"
            aria-label="Post type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            options={POST_TYPES.map((t) => ({ value: t, label: label(t) }))}
          />
          <Button type="submit" loading={posting}>
            Post
          </Button>
        </div>
      </form>
    </Card>
  );
}
