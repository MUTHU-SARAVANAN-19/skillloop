const mongoose = require('mongoose');
const { OFFER_STATUSES } = require('../constants/enums');

const { ObjectId } = mongoose.Schema.Types;

const helpOfferSchema = new mongoose.Schema(
  {
    helpRequestId: { type: ObjectId, ref: 'HelpRequest', required: true },
    helperId: { type: ObjectId, ref: 'User', required: true },
    message: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: OFFER_STATUSES, default: 'PENDING' },
  },
  { timestamps: true },
);

// One offer per person per help request.
helpOfferSchema.index({ helpRequestId: 1, helperId: 1 }, { unique: true });

module.exports = mongoose.model('HelpOffer', helpOfferSchema);
