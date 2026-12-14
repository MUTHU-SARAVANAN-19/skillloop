const { z } = require('zod');
const { objectId, paginationQuery } = require('../../middleware/validationMiddleware');
const { AVAILABILITY_SLOTS, SKILL_CATEGORIES } = require('../../constants/enums');
const { passwordRule } = require('../auth/auth.validation');

// Every field is optional: the client sends only what changed.
// role, status and email are not listed, so they can't be changed here.
const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
    bio: z.string().trim().max(300),
    location: z.string().trim().max(80),
    interests: z.array(z.string().trim().toLowerCase().min(1).max(30)).max(10),
    availability: z.array(z.enum(AVAILABILITY_SLOTS)).max(AVAILABILITY_SLOTS.length),
    profileImage: z.union([z.literal(''), z.url('Enter a valid image URL')]),
  })
  .partial();

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: passwordRule,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const searchUsersQuery = z.object({
  q: z.string().trim().max(60).optional(),
  skill: objectId.optional(),
  category: z.enum(SKILL_CATEGORIES).optional(),
  type: z.enum(['OFFER', 'WANT']).optional(),
  ...paginationQuery,
});

module.exports = { updateProfileSchema, changePasswordSchema, searchUsersQuery };
