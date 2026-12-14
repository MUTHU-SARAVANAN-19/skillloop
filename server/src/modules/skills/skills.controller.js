const sendSuccess = require('../../utils/ApiResponse');
const skillsService = require('./skills.service');

async function listSkills(req, res) {
  const skills = await skillsService.listSkills(req.validated.query);
  sendSuccess(res, 200, 'Skills', { skills });
}

async function createSkill(req, res) {
  const { skill, created } = await skillsService.createSkill(req.validated.body);
  sendSuccess(res, created ? 201 : 200, created ? 'Skill added' : 'Skill already exists', {
    skill,
  });
}

async function getMySkills(req, res) {
  const skills = await skillsService.getUserSkills(req.user._id);
  sendSuccess(res, 200, 'Your skills', { skills });
}

async function addMySkill(req, res) {
  const skill = await skillsService.addUserSkill(req.user._id, req.validated.body);
  sendSuccess(res, 201, 'Skill added to your profile', { skill });
}

async function removeMySkill(req, res) {
  await skillsService.removeUserSkill(req.user._id, req.validated.params.id);
  sendSuccess(res, 200, 'Skill removed');
}

module.exports = { listSkills, createSkill, getMySkills, addMySkill, removeMySkill };
