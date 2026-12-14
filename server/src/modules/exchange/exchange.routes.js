const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const requireAuth = require('../../middleware/authMiddleware');
const { validate, idParamSchema } = require('../../middleware/validationMiddleware');
const {
  createExchangeSchema,
  listExchangesQuery,
  updateStatusSchema,
  feedbackSchema,
} = require('./exchange.validation');
const controller = require('./exchange.controller');

const router = express.Router();
router.use(requireAuth);

const withId = validate({ params: idParamSchema });

router.post('/', validate({ body: createExchangeSchema }), asyncHandler(controller.create));
router.get('/', validate({ query: listExchangesQuery }), asyncHandler(controller.list));
router.get('/:id', withId, asyncHandler(controller.getOne));
router.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: updateStatusSchema }),
  asyncHandler(controller.updateStatus),
);
router.post('/:id/complete', withId, asyncHandler(controller.complete));
router.post(
  '/:id/feedback',
  validate({ params: idParamSchema, body: feedbackSchema }),
  asyncHandler(controller.addFeedback),
);

module.exports = router;
