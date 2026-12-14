const express = require('express');
const { z } = require('zod');
const asyncHandler = require('../../utils/asyncHandler');
const sendSuccess = require('../../utils/ApiResponse');
const requireAuth = require('../../middleware/authMiddleware');
const { validate } = require('../../middleware/validationMiddleware');
const matchingService = require('./matching.service');

const router = express.Router();
router.use(requireAuth);

const limitQuery = z.object({ limit: z.coerce.number().int().min(1).max(20).default(20) });

// The controllers are one line each, so they live here instead of a separate file.
router.get(
  '/people',
  validate({ query: limitQuery }),
  asyncHandler(async (req, res) => {
    const result = await matchingService.getPeopleMatches(req.user, req.validated.query.limit);
    sendSuccess(res, 200, 'Recommended people', result);
  }),
);

router.get(
  '/challenges',
  validate({ query: limitQuery }),
  asyncHandler(async (req, res) => {
    const result = await matchingService.getChallengeMatches(req.user, req.validated.query.limit);
    sendSuccess(res, 200, 'Recommended challenges', result);
  }),
);

module.exports = router;
