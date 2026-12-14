const sendSuccess = require('../../utils/ApiResponse');
const exchangeService = require('./exchange.service');

async function create(req, res) {
  const exchange = await exchangeService.createExchange(req.user._id, req.validated.body);
  sendSuccess(res, 201, 'Exchange request sent', { exchange });
}

async function list(req, res) {
  const result = await exchangeService.listExchanges(req.user._id, req.validated.query);
  sendSuccess(res, 200, 'Exchanges', result);
}

async function getOne(req, res) {
  const exchange = await exchangeService.getExchange(req.user._id, req.validated.params.id);
  sendSuccess(res, 200, 'Exchange', { exchange });
}

async function updateStatus(req, res) {
  const exchange = await exchangeService.updateStatus(
    req.user._id,
    req.validated.params.id,
    req.validated.body.status,
  );
  sendSuccess(res, 200, `Exchange ${exchange.status.toLowerCase()}`, { exchange });
}

async function complete(req, res) {
  const exchange = await exchangeService.confirmCompletion(req.user._id, req.validated.params.id);
  const message =
    exchange.status === 'COMPLETED' ? 'Exchange completed' : 'Waiting for your partner to confirm';
  sendSuccess(res, 200, message, { exchange });
}

async function addFeedback(req, res) {
  const exchange = await exchangeService.addFeedback(
    req.user._id,
    req.validated.params.id,
    req.validated.body,
  );
  sendSuccess(res, 201, 'Thanks for your feedback', { exchange });
}

module.exports = { create, list, getOne, updateStatus, complete, addFeedback };
