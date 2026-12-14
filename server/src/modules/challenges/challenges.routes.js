const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const requireAuth = require('../../middleware/authMiddleware');
const { validate, idParamSchema } = require('../../middleware/validationMiddleware');
const v = require('./challenges.validation');
const c = require('./challenges.controller');

const withId = validate({ params: idParamSchema });
const withIdAnd = (body) => validate({ params: idParamSchema, body });

// /api/challenges
const challengesRouter = express.Router();
challengesRouter.use(requireAuth);
challengesRouter.post('/', validate({ body: v.createChallengeSchema }), asyncHandler(c.create));
challengesRouter.get('/', validate({ query: v.listChallengesQuery }), asyncHandler(c.list));
challengesRouter.get('/:id', withId, asyncHandler(c.getOne));
challengesRouter.patch('/:id', withIdAnd(v.challengeStatusSchema), asyncHandler(c.updateStatus));
challengesRouter.post('/:id/applications', withIdAnd(v.applySchema), asyncHandler(c.apply));
challengesRouter.get('/:id/applications', withId, asyncHandler(c.listApplications));
challengesRouter.get('/:id/team', withId, asyncHandler(c.getTeam));

// /api/applications
const applicationsRouter = express.Router();
applicationsRouter.use(requireAuth);
applicationsRouter.patch(
  '/:id/status',
  withIdAnd(v.applicationStatusSchema),
  asyncHandler(c.respondToApplication),
);

// /api/teams
const teamsRouter = express.Router();
teamsRouter.use(requireAuth);
teamsRouter.get('/me', asyncHandler(c.getMyTeams));
teamsRouter.post('/:id/tasks', withIdAnd(v.createTaskSchema), asyncHandler(c.createTask));
teamsRouter.get(
  '/:id/tasks',
  validate({ params: idParamSchema, query: v.listTasksQuery }),
  asyncHandler(c.listTasks),
);

// /api/tasks
const tasksRouter = express.Router();
tasksRouter.use(requireAuth);
tasksRouter.patch('/:id', withIdAnd(v.updateTaskSchema), asyncHandler(c.updateTask));
tasksRouter.delete('/:id', withId, asyncHandler(c.deleteTask));

module.exports = { challengesRouter, applicationsRouter, teamsRouter, tasksRouter };
