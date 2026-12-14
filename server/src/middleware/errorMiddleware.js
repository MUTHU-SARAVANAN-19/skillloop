// Turns every error into the same JSON shape: { success: false, message, errors }.
const env = require('../config/environment');
const ApiError = require('../utils/ApiError');

// For URLs that match no route.
function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Express knows this is the error handler because it has four parameters.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let message = 'Something went wrong on our side';
  let errors = [];

  if (err instanceof ApiError) {
    // Errors we threw on purpose.
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err.type === 'entity.parse.failed') {
    // The request body was not valid JSON.
    statusCode = 400;
    message = 'Request body is not valid JSON';
  } else if (err.name === 'ValidationError') {
    // A Mongoose schema rule failed.
    statusCode = 400;
    message = 'Invalid data';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    // A bad value, e.g. "abc" used as an id.
    statusCode = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    // A unique index was violated, e.g. the same email twice.
    statusCode = 409;
    message = 'This record already exists';
    errors = Object.keys(err.keyValue || {}).map((field) => ({ field, message: 'Already in use' }));
  }

  // Log unexpected errors for us; never send their details to the user.
  if (statusCode === 500 && !env.isTest) console.error(err);

  res.status(statusCode).json({ success: false, message, errors });
}

module.exports = { notFound, errorHandler };
