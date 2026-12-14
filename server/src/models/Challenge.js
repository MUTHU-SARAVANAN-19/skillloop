const mongoose = require('mongoose');
const { CHALLENGE_STATUSES, SKILL_CATEGORIES } = require('../constants/enums');

const { ObjectId } = mongoose.Schema.Types;

const challengeSchema = new mongoose.Schema(
  {
    creatorId: { type: ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 30, maxlength: 3000 },
    requiredSkills: {
      type: [{ type: ObjectId, ref: 'Skill' }],
      validate: {
        validator: (skills) => skills.length >= 1 && skills.length <= 10,
        message: 'Choose between 1 and 10 required skills',
      },
    },
    expectedOutcomes: { type: String, trim: true, maxlength: 1000, default: '' },
    category: { type: String, enum: SKILL_CATEGORIES, required: true },
    maxTeamSize: { type: Number, min: 2, max: 10, default: 5 },
    status: { type: String, enum: CHALLENGE_STATUSES, default: 'OPEN' },
  },
  { timestamps: true },
);

challengeSchema.index({ status: 1, category: 1, createdAt: -1 });
challengeSchema.index({ requiredSkills: 1 }); // for challenge matching

module.exports = mongoose.model('Challenge', challengeSchema);
