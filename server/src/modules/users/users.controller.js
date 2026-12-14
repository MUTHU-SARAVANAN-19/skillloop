const sendSuccess = require('../../utils/ApiResponse');
const usersService = require('./users.service');

async function getMe(req, res) {
  const profile = await usersService.getMyProfile(req.user);
  sendSuccess(res, 200, 'Your profile', profile);
}

async function updateMe(req, res) {
  const user = await usersService.updateProfile(req.user._id, req.validated.body);
  sendSuccess(res, 200, 'Profile updated', { user });
}

async function changePassword(req, res) {
  await usersService.changePassword(req.user._id, req.validated.body);
  sendSuccess(res, 200, 'Password changed');
}

async function searchUsers(req, res) {
  const result = await usersService.searchUsers(req.user._id, req.validated.query);
  sendSuccess(res, 200, 'Members', result);
}

async function getUser(req, res) {
  const profile = await usersService.getPublicProfile(req.validated.params.id);
  sendSuccess(res, 200, 'Member profile', profile);
}

module.exports = { getMe, updateMe, changePassword, searchUsers, getUser };
