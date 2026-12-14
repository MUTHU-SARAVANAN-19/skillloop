// HelpLoop rules (1 credit = 1 minute of help):
//   create     -> OPEN, credits are HELD from the creator's wallet
//   accept     -> IN_PROGRESS, one helper chosen, other offers rejected
//   mark done  -> AWAITING_CONFIRMATION (by the helper)
//   confirm    -> COMPLETED, held credits RELEASED to the helper (by the creator)
//   cancel     -> CANCELLED, held credits REFUNDED (creator, only while OPEN or IN_PROGRESS)
// Every step that moves credits runs in one transaction with a status condition,
// so it can happen only once even if the button is clicked twice.
const HelpRequest = require('../../models/HelpRequest');
const HelpOffer = require('../../models/HelpOffer');
const ApiError = require('../../utils/ApiError');
const withTransaction = require('../../utils/withTransaction');
const { getSkip, pageResult } = require('../../utils/pagination');
const walletService = require('../wallet/wallet.service');
const { notify } = require('../notifications/notification.service');

const POPULATE = [
  { path: 'creatorId', select: 'name profileImage' },
  { path: 'helperId', select: 'name profileImage' },
];

async function findRequest(id) {
  const helpRequest = await HelpRequest.findById(id);
  if (!helpRequest) throw new ApiError(404, 'Help request not found');
  return helpRequest;
}

async function createHelpRequest(userId, data) {
  // Saving the request and holding the credits happen together, or not at all.
  const helpRequest = await withTransaction(async (session) => {
    const [created] = await HelpRequest.create(
      [{ ...data, creatorId: userId, creditsHeld: data.estimatedMinutes }],
      { session },
    );
    await walletService.holdCredits({
      userId,
      amount: data.estimatedMinutes,
      helpRequest: created,
      session,
    });
    return created;
  });
  return helpRequest.populate(POPULATE);
}

async function listHelpRequests(userId, { view, status, category, q, page, limit }) {
  const filter = {};
  if (view === 'mine') filter.creatorId = userId;
  else if (view === 'helping') filter.helperId = userId;
  else {
    filter.creatorId = { $ne: userId };
    filter.status = 'OPEN';
  }
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (q) filter.$text = { $search: q };

  const [items, total] = await Promise.all([
    HelpRequest.find(filter)
      .populate(POPULATE)
      .sort({ createdAt: -1 })
      .skip(getSkip({ page, limit }))
      .limit(limit),
    HelpRequest.countDocuments(filter),
  ]);
  return pageResult(items, total, { page, limit });
}

// The creator sees every offer; anyone else sees only their own offer.
async function getHelpRequest(userId, id) {
  const helpRequest = await findRequest(id);
  const isCreator = helpRequest.creatorId.equals(userId);

  const offers = isCreator
    ? await HelpOffer.find({ helpRequestId: id })
        .populate('helperId', 'name profileImage')
        .sort({ createdAt: 1 })
    : [];
  const myOffer = isCreator
    ? null
    : await HelpOffer.findOne({ helpRequestId: id, helperId: userId });

  return { helpRequest: await helpRequest.populate(POPULATE), offers, myOffer };
}

async function createOffer(userId, id, { message }) {
  const helpRequest = await findRequest(id);
  if (helpRequest.creatorId.equals(userId)) {
    throw new ApiError(400, 'You cannot offer help on your own request');
  }
  if (helpRequest.status !== 'OPEN') throw new ApiError(409, 'This request is no longer open');

  const existing = await HelpOffer.exists({ helpRequestId: id, helperId: userId });
  if (existing) throw new ApiError(409, 'You have already offered help on this request');

  const offer = await HelpOffer.create({ helpRequestId: id, helperId: userId, message });
  await notify({
    userId: helpRequest.creatorId,
    type: 'HELP_OFFER',
    message: `Someone offered to help with "${helpRequest.title}"`,
    link: `/help/${id}`,
    relatedEntityId: helpRequest._id,
  });
  return offer;
}

async function respondToOffer(userId, offerId, newStatus) {
  const offer = await HelpOffer.findById(offerId);
  if (!offer) throw new ApiError(404, 'Offer not found');
  const helpRequest = await findRequest(offer.helpRequestId);

  // The helper may withdraw their own pending offer.
  if (newStatus === 'WITHDRAWN') {
    if (!offer.helperId.equals(userId))
      throw new ApiError(403, 'Only the helper can withdraw this offer');
    const updated = await HelpOffer.findOneAndUpdate(
      { _id: offerId, status: 'PENDING' },
      { status: 'WITHDRAWN' },
      { returnDocument: 'after' },
    );
    if (!updated) throw new ApiError(409, 'This offer is no longer pending');
    return updated;
  }

  // Accepting and rejecting is for the request's creator only.
  if (!helpRequest.creatorId.equals(userId)) {
    throw new ApiError(403, 'Only the person who asked for help can respond to offers');
  }

  if (newStatus === 'REJECTED') {
    const updated = await HelpOffer.findOneAndUpdate(
      { _id: offerId, status: 'PENDING' },
      { status: 'REJECTED' },
      { returnDocument: 'after' },
    );
    if (!updated) throw new ApiError(409, 'This offer is no longer pending');
    await notify({
      userId: offer.helperId,
      type: 'OFFER_REJECTED',
      message: `Your offer for "${helpRequest.title}" was not accepted`,
      link: `/help/${helpRequest._id}`,
      relatedEntityId: helpRequest._id,
    });
    return updated;
  }

  // ACCEPTED: choose this helper, start the work, reject the other offers.
  const accepted = await withTransaction(async (session) => {
    const started = await HelpRequest.findOneAndUpdate(
      { _id: helpRequest._id, status: 'OPEN' },
      { status: 'IN_PROGRESS', helperId: offer.helperId },
      { session },
    );
    if (!started) throw new ApiError(409, 'This request already has a helper');

    const updated = await HelpOffer.findOneAndUpdate(
      { _id: offerId, status: 'PENDING' },
      { status: 'ACCEPTED' },
      { session, returnDocument: 'after' },
    );
    if (!updated) throw new ApiError(409, 'This offer is no longer pending');

    await HelpOffer.updateMany(
      { helpRequestId: helpRequest._id, _id: { $ne: offerId }, status: 'PENDING' },
      { status: 'REJECTED' },
      { session },
    );
    return updated;
  });

  await notify({
    userId: offer.helperId,
    type: 'OFFER_ACCEPTED',
    message: `Your offer to help with "${helpRequest.title}" was accepted`,
    link: `/help/${helpRequest._id}`,
    relatedEntityId: helpRequest._id,
  });
  return accepted;
}

async function markDone(userId, id) {
  const helpRequest = await findRequest(id);
  if (!helpRequest.helperId?.equals(userId)) {
    throw new ApiError(403, 'Only the chosen helper can mark this as done');
  }

  const updated = await HelpRequest.findOneAndUpdate(
    { _id: id, status: 'IN_PROGRESS' },
    { status: 'AWAITING_CONFIRMATION', helperDoneAt: new Date() },
    { returnDocument: 'after' },
  );
  if (!updated) throw new ApiError(409, 'This request is not in progress');

  await notify({
    userId: helpRequest.creatorId,
    type: 'HELP_DONE',
    message: `Your helper marked "${helpRequest.title}" as done. Please confirm.`,
    link: `/help/${id}`,
    relatedEntityId: helpRequest._id,
  });
  return updated.populate(POPULATE);
}

async function confirmCompletion(userId, id) {
  const helpRequest = await findRequest(id);
  if (!helpRequest.creatorId.equals(userId)) {
    throw new ApiError(403, 'Only the person who asked for help can confirm it');
  }

  await withTransaction(async (session) => {
    // Only one call can move the request out of AWAITING_CONFIRMATION, so the
    // helper is paid exactly once. returnDocument 'before' gives us the amount held.
    const before = await HelpRequest.findOneAndUpdate(
      { _id: id, status: 'AWAITING_CONFIRMATION' },
      { status: 'COMPLETED', completedAt: new Date(), creditsHeld: 0 },
      { session, returnDocument: 'before' },
    );
    if (!before) throw new ApiError(409, 'This request is not waiting for confirmation');

    await walletService.releaseCredits({
      helpRequest: before,
      amount: before.creditsHeld,
      session,
    });
  });

  await notify({
    userId: helpRequest.helperId,
    type: 'HELP_COMPLETED',
    message: `You earned ${helpRequest.creditsHeld} credits for helping with "${helpRequest.title}"`,
    link: '/wallet',
    relatedEntityId: helpRequest._id,
  });
  return (await findRequest(id)).populate(POPULATE);
}

async function cancelRequest(userId, id) {
  const helpRequest = await findRequest(id);
  if (!helpRequest.creatorId.equals(userId)) {
    throw new ApiError(403, 'Only the person who asked for help can cancel it');
  }

  await withTransaction(async (session) => {
    const before = await HelpRequest.findOneAndUpdate(
      { _id: id, status: { $in: ['OPEN', 'IN_PROGRESS'] } },
      { status: 'CANCELLED', creditsHeld: 0 },
      { session, returnDocument: 'before' },
    );
    if (!before) throw new ApiError(409, 'This request can no longer be cancelled');

    if (before.creditsHeld > 0) {
      await walletService.refundCredits({
        helpRequest: before,
        amount: before.creditsHeld,
        session,
      });
    }
    await HelpOffer.updateMany(
      { helpRequestId: id, status: 'PENDING' },
      { status: 'REJECTED' },
      { session },
    );
  });

  if (helpRequest.helperId) {
    await notify({
      userId: helpRequest.helperId,
      type: 'HELP_CANCELLED',
      message: `"${helpRequest.title}" was cancelled by its creator`,
      link: `/help/${id}`,
      relatedEntityId: helpRequest._id,
    });
  }
  return (await findRequest(id)).populate(POPULATE);
}

module.exports = {
  createHelpRequest,
  listHelpRequests,
  getHelpRequest,
  createOffer,
  respondToOffer,
  markDone,
  confirmCompletion,
  cancelRequest,
};
