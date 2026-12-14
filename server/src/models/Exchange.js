const mongoose = require('mongoose');
const { EXCHANGE_STATUSES } = require('../constants/enums');

const { ObjectId } = mongoose.Schema.Types;

// A skill exchange between two users. No credits are involved.
const exchangeSchema = new mongoose.Schema(
  {
    requesterId: { type: ObjectId, ref: 'User', required: true },
    receiverId: { type: ObjectId, ref: 'User', required: true },
    offeredSkill: { type: ObjectId, ref: 'Skill', default: null }, // what the requester teaches
    requestedSkill: { type: ObjectId, ref: 'Skill', required: true }, // what the requester learns
    message: { type: String, trim: true, maxlength: 500, default: '' },
    proposedDuration: { type: Number, min: 15, max: 600, default: 60 }, // minutes
    status: { type: String, enum: EXCHANGE_STATUSES, default: 'PENDING' },
    // Completed only when both people confirm.
    requesterConfirmed: { type: Boolean, default: false },
    receiverConfirmed: { type: Boolean, default: false },
    feedback: [
      {
        fromUserId: { type: ObjectId, ref: 'User', required: true },
        rating: { type: Number, min: 1, max: 5, required: true },
        comment: { type: String, trim: true, maxlength: 500, default: '' },
      },
    ],
  },
  { timestamps: true },
);

exchangeSchema.index({ requesterId: 1, status: 1 });
exchangeSchema.index({ receiverId: 1, status: 1 });
// Only one PENDING request per pair and skill (finished ones don't count).
exchangeSchema.index(
  { requesterId: 1, receiverId: 1, requestedSkill: 1 },
  { unique: true, partialFilterExpression: { status: 'PENDING' } },
);

module.exports = mongoose.model('Exchange', exchangeSchema);
