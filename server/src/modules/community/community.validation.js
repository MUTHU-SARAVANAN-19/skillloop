const { z } = require('zod');
const { objectId, paginationQuery } = require('../../middleware/validationMiddleware');
const { POST_TYPES, REPORT_TARGETS } = require('../../constants/enums');

const createPostSchema = z.object({
  content: z.string().trim().min(1, 'Write something first').max(2000),
  type: z.enum(POST_TYPES).default('GENERAL'),
  image: z.union([z.literal(''), z.url('Enter a valid image URL')]).default(''),
});

const listPostsQuery = z.object({
  type: z.enum(POST_TYPES).optional(),
  author: objectId.optional(),
  ...paginationQuery,
});

const commentSchema = z.object({
  content: z.string().trim().min(1, 'Write a comment first').max(500),
});

const reportSchema = z.object({
  targetType: z.enum(REPORT_TARGETS),
  targetId: objectId,
  reason: z.string().trim().min(10, 'Explain the problem in at least 10 characters').max(500),
});

const notificationsQuery = z.object({
  unread: z.enum(['true', 'false']).optional(),
  ...paginationQuery,
});

module.exports = {
  createPostSchema,
  listPostsQuery,
  commentSchema,
  reportSchema,
  notificationsQuery,
};
