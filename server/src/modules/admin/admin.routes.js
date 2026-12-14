const express = require('express');
const { z } = require('zod');
const asyncHandler = require('../../utils/asyncHandler');
const sendSuccess = require('../../utils/ApiResponse');
const requireAuth = require('../../middleware/authMiddleware');
const requireAdmin = require('../../middleware/adminMiddleware');
const {
  validate,
  idParamSchema,
  objectId,
  paginationQuery,
} = require('../../middleware/validationMiddleware');
const { TRANSACTION_TYPES, REPORT_STATUSES } = require('../../constants/enums');
const admin = require('./admin.service');

const router = express.Router();
// Every admin route: must be logged in AND be an admin.
router.use(requireAuth, requireAdmin);

const usersQuery = z.object({
  q: z.string().trim().max(60).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  role: z.enum(['user', 'admin']).optional(),
  ...paginationQuery,
});
const userStatusSchema = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED']) });
const transactionsQuery = z.object({
  type: z.enum(TRANSACTION_TYPES).optional(),
  userId: objectId.optional(),
  ...paginationQuery,
});
const reportsQuery = z.object({ status: z.enum(REPORT_STATUSES).optional(), ...paginationQuery });
const reportDecisionSchema = z.object({ status: z.enum(['RESOLVED', 'DISMISSED']) });

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    sendSuccess(res, 200, 'Admin dashboard', await admin.getDashboard());
  }),
);

router.get(
  '/users',
  validate({ query: usersQuery }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, 200, 'Users', await admin.listUsers(req.validated.query));
  }),
);

router.patch(
  '/users/:id/status',
  validate({ params: idParamSchema, body: userStatusSchema }),
  asyncHandler(async (req, res) => {
    const user = await admin.setUserStatus(
      req.user._id,
      req.validated.params.id,
      req.validated.body.status,
    );
    sendSuccess(res, 200, `User ${user.status.toLowerCase()}`, { user });
  }),
);

router.get(
  '/transactions',
  validate({ query: transactionsQuery }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, 200, 'Transactions', await admin.listTransactions(req.validated.query));
  }),
);

router.get(
  '/reports',
  validate({ query: reportsQuery }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, 200, 'Reports', await admin.listReports(req.validated.query));
  }),
);

router.patch(
  '/reports/:id',
  validate({ params: idParamSchema, body: reportDecisionSchema }),
  asyncHandler(async (req, res) => {
    const report = await admin.resolveReport(
      req.user._id,
      req.validated.params.id,
      req.validated.body.status,
    );
    sendSuccess(res, 200, `Report ${report.status.toLowerCase()}`, { report });
  }),
);

module.exports = router;
