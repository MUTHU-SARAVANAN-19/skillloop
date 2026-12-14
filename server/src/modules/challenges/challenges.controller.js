const sendSuccess = require('../../utils/ApiResponse');
const challengesService = require('./challenges.service');
const teamsService = require('./teams.service');

// Challenges
async function create(req, res) {
  const challenge = await challengesService.createChallenge(req.user._id, req.validated.body);
  sendSuccess(res, 201, 'Challenge created', { challenge });
}

async function list(req, res) {
  const result = await challengesService.listChallenges(req.user._id, req.validated.query);
  sendSuccess(res, 200, 'Challenges', result);
}

async function getOne(req, res) {
  const result = await challengesService.getChallenge(req.user._id, req.validated.params.id);
  sendSuccess(res, 200, 'Challenge', result);
}

async function updateStatus(req, res) {
  const { id } = req.validated.params;
  const challenge = await challengesService.updateStatus(
    req.user._id,
    id,
    req.validated.body.status,
  );
  sendSuccess(res, 200, 'Challenge updated', { challenge });
}

// Applications
async function apply(req, res) {
  const { id } = req.validated.params;
  const application = await challengesService.apply(req.user._id, id, req.validated.body);
  sendSuccess(res, 201, 'Application sent', { application });
}

async function listApplications(req, res) {
  const applications = await challengesService.listApplications(
    req.user._id,
    req.validated.params.id,
  );
  sendSuccess(res, 200, 'Applications', { applications });
}

async function respondToApplication(req, res) {
  const application = await challengesService.respondToApplication(
    req.user._id,
    req.validated.params.id,
    req.validated.body.status,
  );
  sendSuccess(res, 200, `Application ${application.status.toLowerCase()}`, { application });
}

// Teams and tasks
async function getTeam(req, res) {
  const team = await teamsService.getTeamByChallenge(req.user, req.validated.params.id);
  sendSuccess(res, 200, 'Team', { team });
}

async function getMyTeams(req, res) {
  const teams = await teamsService.getMyTeams(req.user._id);
  sendSuccess(res, 200, 'Your teams', { teams });
}

async function createTask(req, res) {
  const task = await teamsService.createTask(req.user, req.validated.params.id, req.validated.body);
  sendSuccess(res, 201, 'Task created', { task });
}

async function listTasks(req, res) {
  const tasks = await teamsService.listTasks(
    req.user,
    req.validated.params.id,
    req.validated.query,
  );
  sendSuccess(res, 200, 'Tasks', { tasks });
}

async function updateTask(req, res) {
  const task = await teamsService.updateTask(req.user, req.validated.params.id, req.validated.body);
  sendSuccess(res, 200, 'Task updated', { task });
}

async function deleteTask(req, res) {
  await teamsService.deleteTask(req.user, req.validated.params.id);
  sendSuccess(res, 200, 'Task deleted');
}

module.exports = {
  create,
  list,
  getOne,
  updateStatus,
  apply,
  listApplications,
  respondToApplication,
  getTeam,
  getMyTeams,
  createTask,
  listTasks,
  updateTask,
  deleteTask,
};
