// Reads the request, calls the service, sends the response.
const env = require('../../config/environment');
const sendSuccess = require('../../utils/ApiResponse');
const authService = require('./auth.service');

// httpOnly: JavaScript in the browser can't read the cookie (protects against XSS).
// secure: sent only over HTTPS in production.
// sameSite: the browser won't send it with requests from other sites.
const cookieOptions = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.COOKIE_SAMESITE,
  path: '/',
};

function setAuthCookie(res, user) {
  const maxAge = env.JWT_EXPIRES_DAYS * 24 * 60 * 60 * 1000;
  res.cookie(env.COOKIE_NAME, authService.createToken(user), { ...cookieOptions, maxAge });
}

async function register(req, res) {
  const user = await authService.registerUser(req.validated.body);
  setAuthCookie(res, user);
  sendSuccess(res, 201, 'Account created', { user });
}

async function login(req, res) {
  const user = await authService.loginUser(req.validated.body);
  setAuthCookie(res, user);
  sendSuccess(res, 200, 'Logged in', { user });
}

async function logout(req, res) {
  res.clearCookie(env.COOKIE_NAME, cookieOptions);
  sendSuccess(res, 200, 'Logged out');
}

async function getMe(req, res) {
  sendSuccess(res, 200, 'Current user', { user: req.user });
}

module.exports = { register, login, logout, getMe };
