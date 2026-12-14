const sendSuccess = require('../../utils/ApiResponse');
const helpService = require('./help.service');

async function create(req, res) {
  const helpRequest = await helpService.createHelpRequest(req.user._id, req.validated.body);
  sendSuccess(res, 201, 'Help request posted and credits held', { helpRequest });
}

async function list(req, res) {
  const result = await helpService.listHelpRequests(req.user._id, req.validated.query);
  sendSuccess(res, 200, 'Help requests', result);
}

async function getOne(req, res) {
  const result = await helpService.getHelpRequest(req.user._id, req.validated.params.id);
  sendSuccess(res, 200, 'Help request', result);
}

async function createOffer(req, res) {
  const offer = await helpService.createOffer(
    req.user._id,
    req.validated.params.id,
    req.validated.body,
  );
  sendSuccess(res, 201, 'Offer sent', { offer });
}

async function respondToOffer(req, res) {
  const offer = await helpService.respondToOffer(
    req.user._id,
    req.validated.params.id,
    req.validated.body.status,
  );
  sendSuccess(res, 200, `Offer ${offer.status.toLowerCase()}`, { offer });
}

async function markDone(req, res) {
  const helpRequest = await helpService.markDone(req.user._id, req.validated.params.id);
  sendSuccess(res, 200, 'Marked as done. Waiting for confirmation.', { helpRequest });
}

async function complete(req, res) {
  const helpRequest = await helpService.confirmCompletion(req.user._id, req.validated.params.id);
  sendSuccess(res, 200, 'Help confirmed and credits sent to your helper', { helpRequest });
}

async function cancel(req, res) {
  const helpRequest = await helpService.cancelRequest(req.user._id, req.validated.params.id);
  sendSuccess(res, 200, 'Request cancelled and credits refunded', { helpRequest });
}

module.exports = { create, list, getOne, createOffer, respondToOffer, markDone, complete, cancel };
