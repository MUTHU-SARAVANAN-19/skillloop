// Lets a request through only if it comes from a logged-in, active user.
const jwt = require('jsonwebtoken');
const env = require('../config/environment');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

async function requireAuth(req, res, next) {
  try {
    // 1. The token lives in an HTTP-only cookie set at login.
    const token = req.cookies[env.COOKIE_NAME];
    if (!token) throw new ApiError(401, 'Please log in to continue');

    // 2. Check the token's signature and expiry.
    let payload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET);
    } catch {
      throw new ApiError(401, 'Your session has expired. Please log in again');
    }

    // 3. Load the user from the database, so role and status are always current.
    const user = await User.findById(payload.userId);
    if (!user) throw new ApiError(401, 'Please log in to continue');
    if (user.status === 'SUSPENDED') throw new ApiError(403, 'This account has been suspended');

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = requireAuth;
