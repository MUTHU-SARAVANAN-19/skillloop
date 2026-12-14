const Skill = require('../../models/Skill');
const UserSkill = require('../../models/UserSkill');
const ApiError = require('../../utils/ApiError');
const escapeRegex = require('../../utils/escapeRegex');

// The skill catalogue, optionally filtered by name or category.
async function listSkills({ q, category }) {
  const filter = {};
  if (q) filter.name = { $regex: escapeRegex(q), $options: 'i' };
  if (category) filter.category = category;
  return Skill.find(filter).sort({ name: 1 }).limit(200);
}

// Adds a skill to the catalogue, or returns the existing one with the same name.
async function createSkill({ name, category }) {
  const normalizedName = name.trim().replace(/\s+/g, ' ').toLowerCase();
  const existing = await Skill.findOne({ normalizedName });
  if (existing) return { skill: existing, created: false };

  const skill = await Skill.create({ name, category });
  return { skill, created: true };
}

// Turns UserSkill documents into { offers: [...], wants: [...] } for the client.
function groupSkills(userSkills) {
  const grouped = { offers: [], wants: [] };
  for (const item of userSkills) {
    if (!item.skillId) continue; // skill was deleted from the catalogue
    const entry = {
      _id: item._id,
      skillId: item.skillId._id,
      name: item.skillId.name,
      category: item.skillId.category,
      proficiencyLevel: item.proficiencyLevel || null,
    };
    (item.type === 'OFFER' ? grouped.offers : grouped.wants).push(entry);
  }
  return grouped;
}

// A user's skills, grouped into offers and wants.
async function getUserSkills(userId) {
  const userSkills = await UserSkill.find({ userId })
    .populate('skillId', 'name category')
    .sort({ createdAt: 1 });
  return groupSkills(userSkills);
}

async function addUserSkill(userId, { skillId, type, proficiencyLevel }) {
  const skillExists = await Skill.exists({ _id: skillId });
  if (!skillExists) throw new ApiError(404, 'Skill not found');

  const duplicate = await UserSkill.exists({ userId, skillId, type });
  if (duplicate) {
    const list = type === 'OFFER' ? 'skills you offer' : 'skills you want';
    throw new ApiError(409, `This skill is already in your ${list}`);
  }

  const userSkill = await UserSkill.create({
    userId,
    skillId,
    type,
    proficiencyLevel: type === 'OFFER' ? proficiencyLevel : undefined,
  });
  return userSkill.populate('skillId', 'name category');
}

async function removeUserSkill(userId, userSkillId) {
  // Matching on both ids means a user can only delete their own skills.
  const deleted = await UserSkill.findOneAndDelete({ _id: userSkillId, userId });
  if (!deleted) throw new ApiError(404, 'Skill not found in your profile');
}

module.exports = {
  listSkills,
  createSkill,
  groupSkills,
  getUserSkills,
  addUserSkill,
  removeUserSkill,
};
