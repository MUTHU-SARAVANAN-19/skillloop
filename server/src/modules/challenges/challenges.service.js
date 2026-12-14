// ChallengeConnect: post a problem, people apply, the creator builds a team.
// A team is created together with the challenge, with the creator as OWNER.
// Accepting an application adds that person to the team as a MEMBER.
const Challenge = require('../../models/Challenge');
const ChallengeApplication = require('../../models/ChallengeApplication');
const Team = require('../../models/Team');
const Skill = require('../../models/Skill');
const ApiError = require('../../utils/ApiError');
const withTransaction = require('../../utils/withTransaction');
const escapeRegex = require('../../utils/escapeRegex');
const { getSkip, pageResult } = require('../../utils/pagination');
const { notify } = require('../notifications/notification.service');

const POPULATE = [
  { path: 'creatorId', select: 'name profileImage' },
  { path: 'requiredSkills', select: 'name category' },
];

async function findChallenge(id) {
  const challenge = await Challenge.findById(id);
  if (!challenge) throw new ApiError(404, 'Challenge not found');
  return challenge;
}

function assertCreator(challenge, userId) {
  if (!challenge.creatorId.equals(userId)) {
    throw new ApiError(403, 'Only the challenge creator can do this');
  }
}

async function createChallenge(userId, data) {
  const skillIds = [...new Set(data.requiredSkills)];
  const found = await Skill.countDocuments({ _id: { $in: skillIds } });
  if (found !== skillIds.length) throw new ApiError(400, 'One or more skills do not exist');

  // The challenge and its team are created together.
  const challenge = await withTransaction(async (session) => {
    const [created] = await Challenge.create(
      [{ ...data, requiredSkills: skillIds, creatorId: userId }],
      { session },
    );
    await Team.create([{ challengeId: created._id, members: [{ userId, role: 'OWNER' }] }], {
      session,
    });
    return created;
  });
  return challenge.populate(POPULATE);
}

async function listChallenges(userId, { view, status, category, skill, q, page, limit }) {
  const filter = {};
  if (view === 'mine') filter.creatorId = userId;
  else if (view === 'joined') {
    const teams = await Team.find({ members: { $elemMatch: { userId, role: 'MEMBER' } } });
    filter._id = { $in: teams.map((t) => t.challengeId) };
  } else {
    filter.creatorId = { $ne: userId };
    filter.status = 'OPEN';
  }
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (skill) filter.requiredSkills = skill;
  if (q) filter.title = { $regex: escapeRegex(q), $options: 'i' };

  const [items, total] = await Promise.all([
    Challenge.find(filter)
      .populate(POPULATE)
      .sort({ createdAt: -1 })
      .skip(getSkip({ page, limit }))
      .limit(limit),
    Challenge.countDocuments(filter),
  ]);
  return pageResult(items, total, { page, limit });
}

async function getChallenge(userId, id) {
  const challenge = await findChallenge(id);
  const team = await Team.findOne({ challengeId: id }).populate(
    'members.userId',
    'name profileImage',
  );
  const myApplication = await ChallengeApplication.findOne({ challengeId: id, userId });
  const isMember = team.members.some((m) => m.userId._id.equals(userId));

  return { challenge: await challenge.populate(POPULATE), team, myApplication, isMember };
}

async function updateStatus(userId, id, status) {
  const challenge = await findChallenge(id);
  assertCreator(challenge, userId);
  challenge.status = status;
  await challenge.save();
  return challenge.populate(POPULATE);
}

async function apply(userId, id, { message }) {
  const challenge = await findChallenge(id);
  if (challenge.creatorId.equals(userId)) throw new ApiError(400, 'You created this challenge');
  if (challenge.status !== 'OPEN')
    throw new ApiError(409, 'This challenge is not taking applications');

  const team = await Team.findOne({ challengeId: id });
  if (team.members.some((m) => m.userId.equals(userId))) {
    throw new ApiError(409, 'You are already in this team');
  }
  if (team.members.length >= challenge.maxTeamSize) throw new ApiError(409, 'This team is full');

  const existing = await ChallengeApplication.exists({ challengeId: id, userId });
  if (existing) throw new ApiError(409, 'You have already applied to this challenge');

  const application = await ChallengeApplication.create({ challengeId: id, userId, message });
  await notify({
    userId: challenge.creatorId,
    type: 'APPLICATION_RECEIVED',
    message: `New application for "${challenge.title}"`,
    link: `/challenges/${id}`,
    relatedEntityId: challenge._id,
  });
  return application;
}

async function listApplications(userId, id) {
  const challenge = await findChallenge(id);
  assertCreator(challenge, userId);
  return ChallengeApplication.find({ challengeId: id })
    .populate('userId', 'name profileImage bio')
    .sort({ createdAt: 1 });
}

async function respondToApplication(userId, applicationId, newStatus) {
  const application = await ChallengeApplication.findById(applicationId);
  if (!application) throw new ApiError(404, 'Application not found');
  const challenge = await findChallenge(application.challengeId);

  if (newStatus === 'WITHDRAWN') {
    if (!application.userId.equals(userId)) throw new ApiError(403, 'This is not your application');
  } else {
    assertCreator(challenge, userId);
  }

  const updated = await withTransaction(async (session) => {
    const changed = await ChallengeApplication.findOneAndUpdate(
      { _id: applicationId, status: 'PENDING' },
      { status: newStatus },
      { session, returnDocument: 'after' },
    );
    if (!changed) throw new ApiError(409, 'This application is no longer pending');

    if (newStatus === 'ACCEPTED') {
      // Add the member only if the team still has room (checked inside the update).
      const result = await Team.updateOne(
        {
          challengeId: challenge._id,
          $expr: { $lt: [{ $size: '$members' }, challenge.maxTeamSize] },
        },
        { $push: { members: { userId: application.userId, role: 'MEMBER' } } },
        { session },
      );
      if (result.modifiedCount === 0) throw new ApiError(409, 'This team is full');
    }
    return changed;
  });

  if (newStatus !== 'WITHDRAWN') {
    await notify({
      userId: application.userId,
      type: 'APPLICATION_UPDATE',
      message:
        newStatus === 'ACCEPTED'
          ? `You joined the team for "${challenge.title}"`
          : `Your application for "${challenge.title}" was not accepted`,
      link: `/challenges/${challenge._id}`,
      relatedEntityId: challenge._id,
    });
  }
  return updated;
}

module.exports = {
  createChallenge,
  listChallenges,
  getChallenge,
  updateStatus,
  apply,
  listApplications,
  respondToApplication,
};
