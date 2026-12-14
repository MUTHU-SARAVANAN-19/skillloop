const { z } = require('zod');
const { objectId, paginationQuery } = require('../../middleware/validationMiddleware');
const { EXCHANGE_STATUSES } = require('../../constants/enums');

const createExchangeSchema = z.object({
  receiverId: objectId,
  requestedSkill: objectId, // what I want to learn from them
  offeredSkill: objectId.nullable().optional(), // what I teach in return (optional)
  message: z.string().trim().max(500).default(''),
  proposedDuration: z.coerce.number().int().min(15).max(600).default(60),
});

const listExchangesQuery = z.object({
  box: z.enum(['sent', 'received', 'all']).default('all'),
  status: z.enum(EXCHANGE_STATUSES).optional(),
  ...paginationQuery,
});

const updateStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED', 'CANCELLED']),
});

const feedbackSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be 1 to 5').max(5, 'Rating must be 1 to 5'),
  comment: z.string().trim().max(500).default(''),
});

module.exports = { createExchangeSchema, listExchangesQuery, updateStatusSchema, feedbackSchema };
