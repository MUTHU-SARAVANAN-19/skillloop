const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const requireAuth = require('../../middleware/authMiddleware');
const { validate, idParamSchema } = require('../../middleware/validationMiddleware');
const v = require('./community.validation');
const c = require('./community.controller');

const withId = validate({ params: idParamSchema });

// /api/posts
const postsRouter = express.Router();
postsRouter.use(requireAuth);
postsRouter.post('/', validate({ body: v.createPostSchema }), asyncHandler(c.createPost));
postsRouter.get('/', validate({ query: v.listPostsQuery }), asyncHandler(c.listPosts));
postsRouter.get('/:id', withId, asyncHandler(c.getPost));
postsRouter.delete('/:id', withId, asyncHandler(c.deletePost));
postsRouter.post(
  '/:id/comments',
  validate({ params: idParamSchema, body: v.commentSchema }),
  asyncHandler(c.addComment),
);
postsRouter.post('/:id/likes', withId, asyncHandler(c.like));
postsRouter.delete('/:id/likes', withId, asyncHandler(c.unlike));

// /api/comments
const commentsRouter = express.Router();
commentsRouter.use(requireAuth);
commentsRouter.delete('/:id', withId, asyncHandler(c.deleteComment));

// /api/reports
const reportsRouter = express.Router();
reportsRouter.use(requireAuth);
reportsRouter.post('/', validate({ body: v.reportSchema }), asyncHandler(c.report));

// /api/notifications
const notificationsRouter = express.Router();
notificationsRouter.use(requireAuth);
notificationsRouter.get(
  '/',
  validate({ query: v.notificationsQuery }),
  asyncHandler(c.listNotifications),
);
notificationsRouter.patch('/read-all', asyncHandler(c.markAllRead));
notificationsRouter.patch('/:id/read', withId, asyncHandler(c.markRead));

module.exports = { postsRouter, commentsRouter, reportsRouter, notificationsRouter };
