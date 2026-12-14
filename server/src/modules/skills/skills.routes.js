const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const requireAuth = require('../../middleware/authMiddleware');
const { validate, idParamSchema } = require('../../middleware/validationMiddleware');
const { listSkillsQuery, createSkillSchema, addUserSkillSchema } = require('./skills.validation');
const controller = require('./skills.controller');

// /api/skills: the shared catalogue
const skillsRouter = express.Router();
skillsRouter.use(requireAuth);
skillsRouter.get('/', validate({ query: listSkillsQuery }), asyncHandler(controller.listSkills));
skillsRouter.post('/', validate({ body: createSkillSchema }), asyncHandler(controller.createSkill));

// /api/user-skills: the skills on the logged-in user's profile
const userSkillsRouter = express.Router();
userSkillsRouter.use(requireAuth);
userSkillsRouter.get('/me', asyncHandler(controller.getMySkills));
userSkillsRouter.post(
  '/',
  validate({ body: addUserSkillSchema }),
  asyncHandler(controller.addMySkill),
);
userSkillsRouter.delete(
  '/:id',
  validate({ params: idParamSchema }),
  asyncHandler(controller.removeMySkill),
);

module.exports = { skillsRouter, userSkillsRouter };
