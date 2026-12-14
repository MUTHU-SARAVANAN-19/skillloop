const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

// One team per challenge. Members are stored inside the team (a small list).
const teamSchema = new mongoose.Schema(
  {
    challengeId: { type: ObjectId, ref: 'Challenge', required: true, unique: true },
    members: [
      {
        userId: { type: ObjectId, ref: 'User', required: true },
        role: { type: String, enum: ['OWNER', 'MEMBER'], default: 'MEMBER' },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

teamSchema.index({ 'members.userId': 1 }); // "which teams am I in?"

module.exports = mongoose.model('Team', teamSchema);
