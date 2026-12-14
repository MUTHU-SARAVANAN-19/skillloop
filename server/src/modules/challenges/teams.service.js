// Teams and their tasks.
// - Any team member can see the team and its tasks.
// - Only the OWNER (challenge creator) creates, edits, assigns and deletes tasks.
// - The person a task is assigned to can change its status.
const Team = require('../../models/Team');
const Task = require('../../models/Task');
const ApiError = require('../../utils/ApiError');
const { notify } = require('../notifications/notification.service');

const isMemberOf = (team, userId) => team.members.some((m) => m.userId.equals(userId));
const isOwnerOf = (team, userId) =>
  team.members.some((m) => m.userId.equals(userId) && m.role === 'OWNER');

async function findTeamForMember(teamId, user) {
  const team = await Team.findById(teamId);
  if (!team) throw new ApiError(404, 'Team not found');
  if (!isMemberOf(team, user._id) && user.role !== 'admin') {
    throw new ApiError(403, 'Only team members can see this team');
  }
  return team;
}

async function getTeamByChallenge(user, challengeId) {
  const team = await Team.findOne({ challengeId })
    .populate('members.userId', 'name profileImage')
    .populate({ path: 'challengeId', select: 'title status creatorId' });
  if (!team) throw new ApiError(404, 'Team not found');

  const isMember = team.members.some((m) => m.userId._id.equals(user._id));
  if (!isMember && user.role !== 'admin') {
    throw new ApiError(403, 'Only team members can see this team');
  }
  return team;
}

// Teams the user belongs to, for the dashboard's "Active projects".
async function getMyTeams(userId) {
  return Team.find({ 'members.userId': userId })
    .populate('challengeId', 'title status')
    .sort({ updatedAt: -1 });
}

async function createTask(user, teamId, data) {
  const team = await findTeamForMember(teamId, user);
  if (!isOwnerOf(team, user._id)) throw new ApiError(403, 'Only the team owner can create tasks');
  if (data.assignedTo && !isMemberOf(team, data.assignedTo)) {
    throw new ApiError(400, 'Tasks can only be assigned to team members');
  }

  const task = await Task.create({ ...data, teamId, createdBy: user._id });
  if (task.assignedTo && !task.assignedTo.equals(user._id)) {
    await notify({
      userId: task.assignedTo,
      type: 'TASK_ASSIGNED',
      message: `You were assigned a task: "${task.title}"`,
      link: `/challenges/${team.challengeId}/team`,
      relatedEntityId: task._id,
    });
  }
  return task.populate('assignedTo', 'name profileImage');
}

async function listTasks(user, teamId, { status }) {
  await findTeamForMember(teamId, user);
  const filter = { teamId };
  if (status) filter.status = status;
  return Task.find(filter).populate('assignedTo', 'name profileImage').sort({ createdAt: 1 });
}

async function updateTask(user, taskId, changes) {
  const task = await Task.findById(taskId);
  if (!task) throw new ApiError(404, 'Task not found');
  const team = await findTeamForMember(task.teamId, user);

  const isOwner = isOwnerOf(team, user._id);
  const isAssignee = task.assignedTo?.equals(user._id);
  const onlyStatus = Object.keys(changes).every((key) => key === 'status');

  if (!isOwner && !(isAssignee && onlyStatus)) {
    throw new ApiError(
      403,
      'Only the team owner, or the assignee for status, can change this task',
    );
  }
  if (changes.assignedTo && !isMemberOf(team, changes.assignedTo)) {
    throw new ApiError(400, 'Tasks can only be assigned to team members');
  }

  Object.assign(task, changes);
  await task.save();
  return task.populate('assignedTo', 'name profileImage');
}

async function deleteTask(user, taskId) {
  const task = await Task.findById(taskId);
  if (!task) throw new ApiError(404, 'Task not found');
  const team = await findTeamForMember(task.teamId, user);
  if (!isOwnerOf(team, user._id)) throw new ApiError(403, 'Only the team owner can delete tasks');
  await task.deleteOne();
}

module.exports = { getTeamByChallenge, getMyTeams, createTask, listTasks, updateTask, deleteTask };
