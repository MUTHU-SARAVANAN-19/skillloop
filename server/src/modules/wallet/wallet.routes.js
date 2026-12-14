const express = require('express');
const { z } = require('zod');
const asyncHandler = require('../../utils/asyncHandler');
const requireAuth = require('../../middleware/authMiddleware');
const { validate, paginationQuery } = require('../../middleware/validationMiddleware');
const { TRANSACTION_TYPES } = require('../../constants/enums');
const controller = require('./wallet.controller');

const router = express.Router();
router.use(requireAuth);

const transactionsQuery = z.object({
  type: z.enum(TRANSACTION_TYPES).optional(),
  ...paginationQuery,
});

// Read-only on purpose: there is no route that lets a client change a balance.
router.get('/', asyncHandler(controller.getMyWallet));
router.get(
  '/transactions',
  validate({ query: transactionsQuery }),
  asyncHandler(controller.getMyTransactions),
);

module.exports = router;
