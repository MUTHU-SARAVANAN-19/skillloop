const mongoose = require('mongoose');
const { PROFICIENCY_LEVELS } = require('../constants/enums');

const { ObjectId } = mongoose.Schema.Types;

// Links a user to a skill they OFFER (can teach) or WANT (want to learn).
const userSkillSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: 'User', required: true },
    skillId: { type: ObjectId, ref: 'Skill', required: true },
    type: { type: String, enum: ['OFFER', 'WANT'], required: true },
    proficiencyLevel: {
      type: String,
      enum: PROFICIENCY_LEVELS,
      // Required only when the user offers the skill.
      required: function () {
        return this.type === 'OFFER';
      },
    },
  },
  { timestamps: true },
);

// A user can't list the same skill twice the same way.
userSkillSchema.index({ userId: 1, skillId: 1, type: 1 }, { unique: true });
// Fast lookup for matching: "who offers skill X?"
userSkillSchema.index({ skillId: 1, type: 1 });

module.exports = mongoose.model('UserSkill', userSkillSchema);
