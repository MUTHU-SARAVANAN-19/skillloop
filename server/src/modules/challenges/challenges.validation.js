const { z } = require('zod');
const { objectId, paginationQuery } = require('../../middleware/validationMiddleware');
const { SKILL_CATEGORIES, CHALLENGE_STATUSES, TASK_STATUSES } = require('../../constants/enums');

const createChallengeSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(120),
  description: z
    .string()
    .trim()
    .min(30, 'Describe the problem in at least 30 characters')
    .max(3000),
  requiredSkills: z
    .array(objectId)
    .min(1, 'Choose at least one required skill')
    .max(10, 'Choose at most 10 skills'),
  expectedOutcomes: z.string().trim().max(1000).default(''),
  category: z.enum(SKILL_CATEGORIES, { message: 'Choose a category' }),
  maxTeamSize: z.coerce.number().int().min(2).max(10).default(5),
});

// view: browse = open challenges by others, mine = I created, joined = I'm a team member
const listChallengesQuery = z.object({
  view: z.enum(['browse', 'mine', 'joined']).default('browse'),
  status: z.enum(CHALLENGE_STATUSES).optional(),
  category: z.enum(SKILL_CATEGORIES).optional(),
  skill: objectId.optional(),
  q: z.string().trim().max(100).optional(),
  ...paginationQuery,
});

const challengeStatusSchema = z.object({ status: z.enum(CHALLENGE_STATUSES) });

const applySchema = z.object({ message: z.string().trim().max(500).default('') });

const applicationStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED', 'WITHDRAWN']),
});

const createTaskSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  description: z.string().trim().max(1000).default(''),
  assignedTo: objectId.nullable().optional(),
  deadline: z.coerce.date().nullable().optional(),
});

const updateTaskSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
    description: z.string().trim().max(1000),
    assignedTo: objectId.nullable(),
    deadline: z.coerce.date().nullable(),
    status: z.enum(TASK_STATUSES),
  })
  .partial();

const listTasksQuery = z.object({ status: z.enum(TASK_STATUSES).optional() });

module.exports = {
  createChallengeSchema,
  listChallengesQuery,
  challengeStatusSchema,
  applySchema,
  applicationStatusSchema,
  createTaskSchema,
  updateTaskSchema,
  listTasksQuery,
};
