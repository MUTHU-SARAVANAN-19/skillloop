// Every successful response has the same shape: { success, message, data }.
function sendSuccess(res, statusCode, message, data = {}) {
  return res.status(statusCode).json({ success: true, message, data });
}

module.exports = sendSuccess;
