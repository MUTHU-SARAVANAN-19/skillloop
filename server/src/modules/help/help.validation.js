const { z } = require('zod');
const { paginationQuery } = require('../../middleware/validationMiddleware');
const { SKILL_CATEGORIES, HELP_REQUEST_STATUSES } = require('../../constants/enums');

const createHelpRequestSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(100),
  description: z
    .string()
    .trim()
    .min(20, 'Describe the problem in at least 20 characters')
    .max(2000),
  category: z.enum(SKILL_CATEGORIES, { message: 'Choose a category' }),
  estimatedMinutes: z.coerce
    .number()
    .int()
    .min(10, 'At least 10 minutes')
    .max(240, 'At most 240 minutes'),
});

// view: browse = open requests by others, mine = I created, helping = I am the helper
const listHelpRequestsQuery = z.object({
  view: z.enum(['browse', 'mine', 'helping']).default('browse'),
  status: z.enum(HELP_REQUEST_STATUSES).optional(),
  category: z.enum(SKILL_CATEGORIES).optional(),
  q: z.string().trim().max(100).optional(),
  ...paginationQuery,
});

const createOfferSchema = z.object({
  message: z.string().trim().max(500).default(''),
});

const offerStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED', 'WITHDRAWN']),
});

module.exports = {
  createHelpRequestSchema,
  listHelpRequestsQuery,
  createOfferSchema,
  offerStatusSchema,
};
