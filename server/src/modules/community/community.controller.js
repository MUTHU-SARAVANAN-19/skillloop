const sendSuccess = require('../../utils/ApiResponse');
const community = require('./community.service');
const notifications = require('../notifications/notification.service');

const id = (req) => req.validated.params.id;

module.exports = {
  createPost: async (req, res) => {
    const post = await community.createPost(req.user._id, req.validated.body);
    sendSuccess(res, 201, 'Post published', { post });
  },
  listPosts: async (req, res) => {
    sendSuccess(res, 200, 'Posts', await community.listPosts(req.user._id, req.validated.query));
  },
  getPost: async (req, res) => {
    sendSuccess(res, 200, 'Post', await community.getPost(req.user._id, id(req)));
  },
  deletePost: async (req, res) => {
    await community.deletePost(req.user._id, id(req));
    sendSuccess(res, 200, 'Post deleted');
  },
  addComment: async (req, res) => {
    const comment = await community.addComment(req.user._id, id(req), req.validated.body);
    sendSuccess(res, 201, 'Comment added', { comment });
  },
  deleteComment: async (req, res) => {
    await community.deleteComment(req.user._id, id(req));
    sendSuccess(res, 200, 'Comment deleted');
  },
  like: async (req, res) => {
    sendSuccess(res, 200, 'Liked', { post: await community.likePost(req.user._id, id(req)) });
  },
  unlike: async (req, res) => {
    sendSuccess(res, 200, 'Unliked', { post: await community.unlikePost(req.user._id, id(req)) });
  },
  report: async (req, res) => {
    const report = await community.reportContent(req.user._id, req.validated.body);
    sendSuccess(res, 201, 'Thanks. An admin will review this.', { report });
  },
  listNotifications: async (req, res) => {
    const result = await notifications.listNotifications(req.user._id, req.validated.query);
    sendSuccess(res, 200, 'Notifications', result);
  },
  markRead: async (req, res) => {
    const notification = await notifications.markRead(req.user._id, id(req));
    sendSuccess(res, 200, 'Marked as read', { notification });
  },
  markAllRead: async (req, res) => {
    await notifications.markAllRead(req.user._id);
    sendSuccess(res, 200, 'All marked as read');
  },
};
