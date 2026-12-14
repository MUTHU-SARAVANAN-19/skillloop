// Lets a request through only if the logged-in user is an admin.
// Always used after requireAuth, which sets req.user.
const ApiError = require('../utils/ApiError');

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return next(new ApiError(403, 'Administrator access required'));
  }
  next();
}

module.exports = requireAdmin;
