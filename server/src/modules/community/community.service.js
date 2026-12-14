// Community Hub: posts, comments, likes and reports.
// Deleting is "soft": the post or comment gets isRemoved = true and is hidden,
// so admins can still review what happened.
const Post = require('../../models/Post');
const Comment = require('../../models/Comment');
const Report = require('../../models/Report');
const User = require('../../models/User');
const ApiError = require('../../utils/ApiError');
const { getSkip, pageResult } = require('../../utils/pagination');
const { notify } = require('../notifications/notification.service');

const AUTHOR = { path: 'userId', select: 'name profileImage' };

// Sends a like count and "did I like it?" instead of the full list of user ids.
function toPostView(post, userId) {
  const { likes, ...rest } = post.toJSON();
  return {
    ...rest,
    likeCount: likes.length,
    likedByMe: likes.some((id) => String(id) === String(userId)),
  };
}

async function findVisiblePost(id) {
  const post = await Post.findOne({ _id: id, isRemoved: false });
  if (!post) throw new ApiError(404, 'Post not found');
  return post;
}

async function createPost(userId, data) {
  const post = await Post.create({ ...data, userId });
  return toPostView(await post.populate(AUTHOR), userId);
}

async function listPosts(userId, { type, author, page, limit }) {
  const filter = { isRemoved: false };
  if (type) filter.type = type;
  if (author) filter.userId = author;

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .populate(AUTHOR)
      .sort({ createdAt: -1 })
      .skip(getSkip({ page, limit }))
      .limit(limit),
    Post.countDocuments(filter),
  ]);
  return pageResult(
    posts.map((post) => toPostView(post, userId)),
    total,
    { page, limit },
  );
}

async function getPost(userId, id) {
  const post = await findVisiblePost(id);
  const comments = await Comment.find({ postId: id, isRemoved: false })
    .populate(AUTHOR)
    .sort({ createdAt: 1 });
  return { post: toPostView(await post.populate(AUTHOR), userId), comments };
}

async function deletePost(userId, id) {
  const post = await findVisiblePost(id);
  if (!post.userId.equals(userId)) throw new ApiError(403, 'You can only delete your own posts');
  post.isRemoved = true;
  await post.save();
}

async function addComment(userId, postId, { content }) {
  const post = await findVisiblePost(postId);
  const comment = await Comment.create({ postId, userId, content });
  await Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } });

  if (!post.userId.equals(userId)) {
    await notify({
      userId: post.userId,
      type: 'POST_COMMENT',
      message: 'Someone commented on your post',
      link: '/community',
      relatedEntityId: post._id,
    });
  }
  return comment.populate(AUTHOR);
}

async function deleteComment(userId, commentId) {
  const comment = await Comment.findOne({ _id: commentId, isRemoved: false });
  if (!comment) throw new ApiError(404, 'Comment not found');
  if (!comment.userId.equals(userId))
    throw new ApiError(403, 'You can only delete your own comments');

  comment.isRemoved = true;
  await comment.save();
  await Post.updateOne({ _id: comment.postId }, { $inc: { commentCount: -1 } });
}

// $addToSet adds the user id only if it isn't there yet, so liking twice counts once.
async function likePost(userId, postId) {
  const post = await findVisiblePost(postId);
  const result = await Post.updateOne({ _id: postId }, { $addToSet: { likes: userId } });

  if (result.modifiedCount === 1 && !post.userId.equals(userId)) {
    await notify({
      userId: post.userId,
      type: 'POST_LIKE',
      message: 'Someone liked your post',
      link: '/community',
      relatedEntityId: post._id,
    });
  }
  return toPostView(await Post.findById(postId).populate(AUTHOR), userId);
}

async function unlikePost(userId, postId) {
  await findVisiblePost(postId);
  await Post.updateOne({ _id: postId }, { $pull: { likes: userId } });
  return toPostView(await Post.findById(postId).populate(AUTHOR), userId);
}

async function reportContent(userId, { targetType, targetId, reason }) {
  const models = { POST: Post, COMMENT: Comment, USER: User };
  const exists = await models[targetType].exists({ _id: targetId });
  if (!exists) throw new ApiError(404, 'The reported item was not found');

  const already = await Report.exists({ reporterId: userId, targetType, targetId });
  if (already) throw new ApiError(409, 'You have already reported this');

  return Report.create({ reporterId: userId, targetType, targetId, reason });
}

module.exports = {
  createPost,
  listPosts,
  getPost,
  deletePost,
  addComment,
  deleteComment,
  likePost,
  unlikePost,
  reportContent,
};
