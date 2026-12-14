const bcrypt = require('bcryptjs');
const env = require('../../config/environment');
const User = require('../../models/User');
const Skill = require('../../models/Skill');
const UserSkill = require('../../models/UserSkill');
const Exchange = require('../../models/Exchange');
const ApiError = require('../../utils/ApiError');
const escapeRegex = require('../../utils/escapeRegex');
const { getSkip, pageResult } = require('../../utils/pagination');
const skillsService = require('../skills/skills.service');

// What other members may see about a user (no email, role or status).
const PUBLIC_FIELDS = 'name bio location interests availability profileImage createdAt';

// Average rating from feedback that OTHER people left in completed exchanges.
async function getRating(userId) {
  const exchanges = await Exchange.find({
    status: 'COMPLETED',
    $or: [{ requesterId: userId }, { receiverId: userId }],
  }).select('feedback');

  const ratings = exchanges
    .flatMap((exchange) => exchange.feedback)
    .filter((entry) => !entry.fromUserId.equals(userId))
    .map((entry) => entry.rating);

  const average = ratings.length
    ? Math.round((ratings.reduce((sum, r) => sum + r, 0) / ratings.length) * 10) / 10
    : null;
  return { average, count: ratings.length };
}

async function getMyProfile(user) {
  const [skills, rating] = await Promise.all([
    skillsService.getUserSkills(user._id),
    getRating(user._id),
  ]);
  return { user, skills, rating };
}

async function getPublicProfile(userId) {
  const user = await User.findOne({ _id: userId, status: 'ACTIVE' }).select(PUBLIC_FIELDS);
  if (!user) throw new ApiError(404, 'Member not found');

  const [skills, rating] = await Promise.all([
    skillsService.getUserSkills(userId),
    getRating(userId),
  ]);
  return { user, skills, rating };
}

async function updateProfile(userId, changes) {
  // `changes` was already cleaned by updateProfileSchema, so it only holds allowed fields.
  return User.findByIdAndUpdate(
    userId,
    { $set: changes },
    { returnDocument: 'after', runValidators: true },
  );
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  const correct = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!correct) {
    throw new ApiError(400, 'Current password is incorrect', [
      { field: 'currentPassword', message: 'Current password is incorrect' },
    ]);
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
  await user.save();
}

// Search members by name, skill, skill category and OFFER/WANT.
async function searchUsers(currentUserId, { q, skill, category, type, page, limit }) {
  const filter = { _id: { $ne: currentUserId }, status: 'ACTIVE' };
  if (q) filter.name = { $regex: escapeRegex(q), $options: 'i' };

  if (skill || category || type) {
    const skillFilter = {};
    if (skill) skillFilter.skillId = skill;
    else if (category)
      skillFilter.skillId = { $in: await Skill.find({ category }).distinct('_id') };
    if (type) skillFilter.type = type;

    const userIds = await UserSkill.distinct('userId', skillFilter);
    filter._id.$in = userIds;
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select(PUBLIC_FIELDS)
      .sort({ createdAt: -1 })
      .skip(getSkip({ page, limit }))
      .limit(limit),
    User.countDocuments(filter),
  ]);

  // Load the skills of all users on this page in ONE query, then attach them.
  const userSkills = await UserSkill.find({ userId: { $in: users.map((u) => u._id) } }).populate(
    'skillId',
    'name category',
  );
  const items = users.map((user) => ({
    ...user.toJSON(),
    skills: skillsService.groupSkills(userSkills.filter((us) => us.userId.equals(user._id))),
  }));

  return pageResult(items, total, { page, limit });
}

module.exports = { getMyProfile, getPublicProfile, updateProfile, changePassword, searchUsers };
