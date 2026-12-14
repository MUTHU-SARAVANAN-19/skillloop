// An error we throw on purpose, with an HTTP status code.
// Example: throw new ApiError(404, 'Help request not found');
class ApiError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

module.exports = ApiError;
