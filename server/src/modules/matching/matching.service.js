// SmartMatch: MongoDB finds candidates, scoring.js ranks them.
const User = require('../../models/User');
const UserSkill = require('../../models/UserSkill');
const Challenge = require('../../models/Challenge');
const ChallengeApplication = require('../../models/ChallengeApplication');
const Team = require('../../models/Team');
const skillsService = require('../skills/skills.service');
const { scorePerson, scoreChallenge } = require('./scoring');

const MAX_CANDIDATES = 200;

async function getPeopleMatches(user, limit) {
  const mySkills = await skillsService.getUserSkills(user._id);
  const wantIds = mySkills.wants.map((s) => s.skillId);
  const offerIds = mySkills.offers.map((s) => s.skillId);
  if (wantIds.length === 0 && offerIds.length === 0) return { items: [], needsSkills: true };

  // Step 1 (database): people who OFFER what I want, or WANT what I offer.
  const candidateIds = (
    await UserSkill.distinct('userId', {
      userId: { $ne: user._id },
      $or: [
        { skillId: { $in: wantIds }, type: 'OFFER' },
        { skillId: { $in: offerIds }, type: 'WANT' },
      ],
    })
  ).slice(0, MAX_CANDIDATES);

  // Load all candidates and all their skills in two queries.
  const [candidates, candidateSkills] = await Promise.all([
    User.find({ _id: { $in: candidateIds }, status: 'ACTIVE' }).select(
      'name bio location interests availability profileImage',
    ),
    UserSkill.find({ userId: { $in: candidateIds } }).populate('skillId', 'name category'),
  ]);

  // Step 2 (JavaScript): score each candidate and keep the best.
  const me = { user, skills: mySkills };
  const items = candidates
    .map((candidate) => {
      const skills = skillsService.groupSkills(
        candidateSkills.filter((us) => us.userId.equals(candidate._id)),
      );
      return { user: candidate, skills, ...scorePerson(me, { user: candidate, skills }) };
    })
    .filter((match) => match.breakdown.skill > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return { items, needsSkills: false };
}

async function getChallengeMatches(user, limit) {
  const mySkills = await skillsService.getUserSkills(user._id);
  if (mySkills.offers.length === 0) return { items: [], needsSkills: true };

  // Skip challenges I created, already joined or already applied to.
  const [joined, applied] = await Promise.all([
    Team.distinct('challengeId', { 'members.userId': user._id }),
    ChallengeApplication.distinct('challengeId', { userId: user._id }),
  ]);

  const challenges = await Challenge.find({
    status: 'OPEN',
    creatorId: { $ne: user._id },
    _id: { $nin: [...joined, ...applied] },
    requiredSkills: { $in: mySkills.offers.map((s) => s.skillId) },
  })
    .populate('requiredSkills', 'name category')
    .populate('creatorId', 'name profileImage')
    .limit(MAX_CANDIDATES);

  const items = challenges
    .map((challenge) => ({
      challenge,
      ...scoreChallenge(mySkills.offers, challenge.requiredSkills),
    }))
    .sort((a, b) => b.score - a.score || b.challenge.createdAt - a.challenge.createdAt)
    .slice(0, limit);

  return { items, needsSkills: false };
}

module.exports = { getPeopleMatches, getChallengeMatches };
