const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const requireAuth = require('../../middleware/authMiddleware');
const { validate, idParamSchema } = require('../../middleware/validationMiddleware');
const {
  createHelpRequestSchema,
  listHelpRequestsQuery,
  createOfferSchema,
  offerStatusSchema,
} = require('./help.validation');
const controller = require('./help.controller');

const withId = validate({ params: idParamSchema });

// /api/help-requests
const helpRequestsRouter = express.Router();
helpRequestsRouter.use(requireAuth);
helpRequestsRouter.post(
  '/',
  validate({ body: createHelpRequestSchema }),
  asyncHandler(controller.create),
);
helpRequestsRouter.get(
  '/',
  validate({ query: listHelpRequestsQuery }),
  asyncHandler(controller.list),
);
helpRequestsRouter.get('/:id', withId, asyncHandler(controller.getOne));
helpRequestsRouter.post(
  '/:id/offers',
  validate({ params: idParamSchema, body: createOfferSchema }),
  asyncHandler(controller.createOffer),
);
helpRequestsRouter.post('/:id/mark-done', withId, asyncHandler(controller.markDone));
helpRequestsRouter.post('/:id/complete', withId, asyncHandler(controller.complete));
helpRequestsRouter.post('/:id/cancel', withId, asyncHandler(controller.cancel));

// /api/help-offers
const helpOffersRouter = express.Router();
helpOffersRouter.use(requireAuth);
helpOffersRouter.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: offerStatusSchema }),
  asyncHandler(controller.respondToOffer),
);

module.exports = { helpRequestsRouter, helpOffersRouter };
