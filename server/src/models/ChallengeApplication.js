const mongoose = require('mongoose');
const { OFFER_STATUSES } = require('../constants/enums');

const { ObjectId } = mongoose.Schema.Types;

const challengeApplicationSchema = new mongoose.Schema(
  {
    challengeId: { type: ObjectId, ref: 'Challenge', required: true },
    userId: { type: ObjectId, ref: 'User', required: true },
    message: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: OFFER_STATUSES, default: 'PENDING' },
  },
  { timestamps: true },
);

// One application per user per challenge.
challengeApplicationSchema.index({ challengeId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('ChallengeApplication', challengeApplicationSchema);
