// SmartMatch scoring: simple, explainable rules (no AI or machine learning).
// These are plain functions with no database access, so they are easy to unit-test.
//
// Match score = 0.60 × skill + 0.25 × interest + 0.15 × availability   (each part 0-100)

const WEIGHTS = { skill: 0.6, interest: 0.25, availability: 0.15 };

// How much a match on a skill counts, by the teacher's level.
const LEVEL_WEIGHT = { BEGINNER: 0.4, INTERMEDIATE: 0.7, ADVANCED: 0.9, EXPERT: 1.0 };

// Inside the skill score: being able to teach ME counts more than me teaching THEM.
const FORWARD_SHARE = 0.7;
const BACKWARD_SHARE = 0.3;

const levelWeight = (level) => LEVEL_WEIGHT[level] || LEVEL_WEIGHT.INTERMEDIATE;
const round = (n) => Math.round(n);

// Share of items two lists have in common, 0-100 (Jaccard similarity).
function overlapScore(listA = [], listB = []) {
  const a = new Set(listA);
  const b = new Set(listB);
  const union = new Set([...a, ...b]);
  if (union.size === 0) return 0;
  const shared = [...a].filter((item) => b.has(item)).length;
  return (shared / union.size) * 100;
}

// person = { offers: [{ skillId, name, proficiencyLevel }], wants: [{ skillId, name }] }
function skillCompatibility(me, them) {
  const theirOffers = new Map(them.offers.map((s) => [String(s.skillId), s]));
  const myOffers = new Map(me.offers.map((s) => [String(s.skillId), s]));

  // Forward: what they can teach me, weighted by their level.
  const canTeachMe = me.wants
    .filter((want) => theirOffers.has(String(want.skillId)))
    .map((want) => theirOffers.get(String(want.skillId)));
  const forward = me.wants.length
    ? canTeachMe.reduce((sum, s) => sum + levelWeight(s.proficiencyLevel), 0) / me.wants.length
    : 0;

  // Backward: what I can teach them, weighted by my level.
  const iCanTeach = them.wants
    .filter((want) => myOffers.has(String(want.skillId)))
    .map((want) => myOffers.get(String(want.skillId)));
  const backward = them.wants.length
    ? iCanTeach.reduce((sum, s) => sum + levelWeight(s.proficiencyLevel), 0) / them.wants.length
    : 0;

  return {
    score: 100 * (FORWARD_SHARE * forward + BACKWARD_SHARE * backward),
    canTeachMe,
    iCanTeach,
    mutual: canTeachMe.length > 0 && iCanTeach.length > 0,
  };
}

function availabilityCompatibility(myAvailability = [], theirAvailability = []) {
  // Unknown availability is neutral (50), so empty profiles aren't punished too hard.
  if (myAvailability.length === 0 || theirAvailability.length === 0) return 50;
  return overlapScore(myAvailability, theirAvailability);
}

const levelText = (level) => (level ? ` (${level.charAt(0)}${level.slice(1).toLowerCase()})` : '');
const slotText = (slot) => slot.replace('_', ' ').toLowerCase();

// Scores one candidate for me and explains why.
// me / them = { user: { interests, availability }, skills: { offers, wants } }
function scorePerson(me, them) {
  const skill = skillCompatibility(me.skills, them.skills);
  const interest = overlapScore(me.user.interests, them.user.interests);
  const availability = availabilityCompatibility(me.user.availability, them.user.availability);
  const score =
    WEIGHTS.skill * skill.score + WEIGHTS.interest * interest + WEIGHTS.availability * availability;

  const reasons = [];
  for (const s of skill.canTeachMe)
    reasons.push(`Can teach you ${s.name}${levelText(s.proficiencyLevel)}`);
  for (const s of skill.iCanTeach) reasons.push(`Wants to learn ${s.name}, which you offer`);
  const sharedInterests = (me.user.interests || []).filter((i) => them.user.interests?.includes(i));
  if (sharedInterests.length) reasons.push(`Shared interests: ${sharedInterests.join(', ')}`);
  const sharedSlots = (me.user.availability || []).filter((a) =>
    them.user.availability?.includes(a),
  );
  if (sharedSlots.length) reasons.push(`Both free: ${sharedSlots.map(slotText).join(', ')}`);

  return {
    score: round(score),
    breakdown: {
      skill: round(skill.score),
      interest: round(interest),
      availability: round(availability),
    },
    mutual: skill.mutual,
    reasons,
  };
}

// How well my offered skills cover a challenge's required skills (0-100).
function scoreChallenge(myOffers, requiredSkills) {
  const mine = new Map(myOffers.map((s) => [String(s.skillId), s]));
  const matched = requiredSkills.filter((r) => mine.has(String(r._id)));
  const missing = requiredSkills.filter((r) => !mine.has(String(r._id)));
  const coverage = requiredSkills.length
    ? (matched.reduce((sum, r) => sum + levelWeight(mine.get(String(r._id)).proficiencyLevel), 0) /
        requiredSkills.length) *
      100
    : 0;

  return {
    score: round(coverage),
    matchedSkills: matched.map((s) => s.name),
    missingSkills: missing.map((s) => s.name),
    reasons: [
      `You offer ${matched.length} of ${requiredSkills.length} required skills: ${matched.map((s) => s.name).join(', ')}`,
    ],
  };
}

module.exports = {
  scorePerson,
  scoreChallenge,
  overlapScore,
  skillCompatibility,
  LEVEL_WEIGHT,
  WEIGHTS,
};
