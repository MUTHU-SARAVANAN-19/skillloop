const mongoose = require('mongoose');
const { REPORT_TARGETS, REPORT_STATUSES } = require('../constants/enums');

const { ObjectId } = mongoose.Schema.Types;

// A user reporting a post, comment or user to the admins.
const reportSchema = new mongoose.Schema(
  {
    reporterId: { type: ObjectId, ref: 'User', required: true },
    targetType: { type: String, enum: REPORT_TARGETS, required: true },
    targetId: { type: ObjectId, required: true },
    reason: { type: String, required: true, trim: true, minlength: 10, maxlength: 500 },
    status: { type: String, enum: REPORT_STATUSES, default: 'OPEN' },
    resolvedBy: { type: ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

reportSchema.index({ status: 1, createdAt: -1 });
// A user can report the same thing only once.
reportSchema.index({ reporterId: 1, targetType: 1, targetId: 1 }, { unique: true });

module.exports = mongoose.model('Report', reportSchema);
