const { z } = require('zod');
const { objectId } = require('../../middleware/validationMiddleware');
const { SKILL_CATEGORIES, PROFICIENCY_LEVELS } = require('../../constants/enums');

const listSkillsQuery = z.object({
  q: z.string().trim().max(60).optional(),
  category: z.enum(SKILL_CATEGORIES).optional(),
});

const createSkillSchema = z.object({
  name: z.string().trim().min(1, 'Skill name is required').max(60),
  category: z.enum(SKILL_CATEGORIES, { message: 'Choose a category' }),
});

const addUserSkillSchema = z
  .object({
    skillId: objectId,
    type: z.enum(['OFFER', 'WANT']),
    proficiencyLevel: z.enum(PROFICIENCY_LEVELS).optional(),
  })
  .refine((data) => data.type === 'WANT' || data.proficiencyLevel, {
    message: 'Choose your level for skills you offer',
    path: ['proficiencyLevel'],
  });

module.exports = { listSkillsQuery, createSkillSchema, addUserSkillSchema };
