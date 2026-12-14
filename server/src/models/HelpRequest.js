const mongoose = require('mongoose');
const { HELP_REQUEST_STATUSES, SKILL_CATEGORIES } = require('../constants/enums');

const { ObjectId } = mongoose.Schema.Types;

const helpRequestSchema = new mongoose.Schema(
  {
    creatorId: { type: ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 100 },
    description: { type: String, required: true, trim: true, minlength: 20, maxlength: 2000 },
    category: { type: String, enum: SKILL_CATEGORIES, required: true },
    // Minutes of help needed = credits held (1 credit = 1 minute).
    estimatedMinutes: { type: Number, required: true, min: 10, max: 240 },
    status: { type: String, enum: HELP_REQUEST_STATUSES, default: 'OPEN' },
    helperId: { type: ObjectId, ref: 'User', default: null }, // set when an offer is accepted
    creditsHeld: { type: Number, min: 0, default: 0 },
    helperDoneAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

helpRequestSchema.index({ status: 1, category: 1, createdAt: -1 });
helpRequestSchema.index({ creatorId: 1 });
helpRequestSchema.index({ helperId: 1 });
helpRequestSchema.index({ title: 'text', description: 'text' }); // for search

module.exports = mongoose.model('HelpRequest', helpRequestSchema);
