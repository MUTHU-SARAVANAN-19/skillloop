import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag, Heart, MessageCircle, Trash2 } from 'lucide-react';
import { postsApi } from '../../api';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { label } from '../../utils/constants';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import Avatar from '../../components/Avatar';

const typeColors = {
  GENERAL: 'bg-slate-100 text-slate-700',
  QUESTION: 'bg-amber-50 text-amber-700',
  LEARNING: 'bg-emerald-50 text-emerald-700',
};

export default function PostCard({ post: initialPost, onChange }) {
  const { user } = useAuth();
  const [post, setPost] = useState(initialPost);
  const [comments, setComments] = useState(null); // null = not loaded yet
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  const isMine = post.userId._id === user._id;

  async function run(action) {
    setMessage({ type: '', text: '' });
    try {
      await action();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    }
  }

  const toggleLike = () =>
    run(async () => {
      const data = post.likedByMe ? await postsApi.unlike(post._id) : await postsApi.like(post._id);
      setPost(data.post);
    });

  const toggleComments = () =>
    run(async () => {
      if (!showComments && comments === null) {
        const data = await postsApi.getById(post._id);
        setComments(data.comments);
      }
      setShowComments(!showComments);
    });

  const addComment = (event) => {
    event.preventDefault();
    if (!newComment.trim()) return;
    run(async () => {
      const data = await postsApi.comment(post._id, { content: newComment });
      setComments([...(comments || []), data.comment]);
      setPost({ ...post, commentCount: post.commentCount + 1 });
      setNewComment('');
    });
  };

  const removeComment = (commentId) =>
    run(async () => {
      await postsApi.removeComment(commentId);
      setComments(comments.filter((c) => c._id !== commentId));
      setPost({ ...post, commentCount: post.commentCount - 1 });
    });

  const report = (event) => {
    event.preventDefault();
    run(async () => {
      await postsApi.report({ targetType: 'POST', targetId: post._id, reason });
      setReporting(false);
      setReason('');
      setMessage({ type: 'success', text: 'Thanks. An admin will review this post.' });
    });
  };

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <Link
          to={isMine ? '/profile' : `/users/${post.userId._id}`}
          className="flex items-center gap-3"
        >
          <Avatar user={post.userId} size="sm" />
          <div>
            <p className="text-sm font-medium text-slate-900">{post.userId.name}</p>
            <p className="text-xs text-slate-500">{new Date(post.createdAt).toLocaleString()}</p>
          </div>
        </Link>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${typeColors[post.type]}`}>
          {label(post.type)}
        </span>
      </div>

      <p className="mt-3 text-sm whitespace-pre-line text-slate-800">{post.content}</p>

      <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={toggleLike}
          aria-pressed={post.likedByMe}
          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-sm hover:bg-slate-100 ${post.likedByMe ? 'text-rose-600' : 'text-slate-600'}`}
        >
          <Heart
            className="h-4 w-4"
            fill={post.likedByMe ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          {post.likeCount} {post.likeCount === 1 ? 'like' : 'likes'}
        </button>
        <button
          type="button"
          onClick={toggleComments}
          aria-expanded={showComments}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
        </button>
        <span className="flex-1" />
        {isMine ? (
          <button
            type="button"
            onClick={() =>
              run(async () => {
                await postsApi.remove(post._id);
                onChange();
              })
            }
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setReporting(!reporting)}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            <Flag className="h-4 w-4" aria-hidden="true" /> Report
          </button>
        )}
      </div>

      <div className="mt-2 space-y-3">
        <Alert type={message.type}>{message.text}</Alert>

        {reporting && (
          <form onSubmit={report} className="flex flex-col gap-2 sm:flex-row">
            <input
              aria-label="Reason for reporting"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              minLength={10}
              maxLength={500}
              required
              placeholder="What's wrong with this post? (10+ characters)"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-200 focus:outline-none"
            />
            <Button type="submit" variant="danger" size="sm">
              Send report
            </Button>
          </form>
        )}

        {showComments && (
          <div className="space-y-3 rounded-lg bg-slate-50 p-3">
            {comments?.length === 0 && <p className="text-sm text-slate-500">No comments yet.</p>}
            <ul className="space-y-3">
              {comments?.map((comment) => (
                <li key={comment._id} className="flex items-start gap-2">
                  <Avatar user={comment.userId} size="sm" />
                  <div className="flex-1">
                    <p className="text-xs font-medium text-slate-900">{comment.userId.name}</p>
                    <p className="text-sm text-slate-700">{comment.content}</p>
                  </div>
                  {comment.userId._id === user._id && (
                    <button
                      type="button"
                      onClick={() => removeComment(comment._id)}
                      aria-label="Delete comment"
                      className="rounded p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <form onSubmit={addComment} className="flex gap-2">
              <input
                aria-label="Write a comment"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                maxLength={500}
                placeholder="Write a comment..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:ring-4 focus:ring-indigo-200 focus:outline-none"
              />
              <Button type="submit" size="sm">
                Comment
              </Button>
            </form>
          </div>
        )}
      </div>
    </Card>
  );
}
