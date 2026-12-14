const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const requireAuth = require('../../middleware/authMiddleware');
const { validate, idParamSchema } = require('../../middleware/validationMiddleware');
const {
  updateProfileSchema,
  changePasswordSchema,
  searchUsersQuery,
} = require('./users.validation');
const controller = require('./users.controller');

const router = express.Router();
router.use(requireAuth); // every route below needs a logged-in user

router.get('/', validate({ query: searchUsersQuery }), asyncHandler(controller.searchUsers));
// "/me" routes come before "/:id", otherwise "me" would be read as an id.
router.get('/me', asyncHandler(controller.getMe));
router.put('/me', validate({ body: updateProfileSchema }), asyncHandler(controller.updateMe));
router.put(
  '/me/password',
  validate({ body: changePasswordSchema }),
  asyncHandler(controller.changePassword),
);
router.get('/:id', validate({ params: idParamSchema }), asyncHandler(controller.getUser));

module.exports = router;
