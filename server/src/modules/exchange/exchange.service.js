// Skill exchange rules:
//   PENDING -> ACCEPTED or REJECTED (by the receiver) or CANCELLED (by the requester)
//   ACCEPTED -> COMPLETED once BOTH people confirm
//   COMPLETED -> each person may leave one rating
// No credits move in an exchange.
const Exchange = require('../../models/Exchange');
const User = require('../../models/User');
const UserSkill = require('../../models/UserSkill');
const ApiError = require('../../utils/ApiError');
const { getSkip, pageResult } = require('../../utils/pagination');
const { notify } = require('../notifications/notification.service');

// Fill in names instead of bare ids when sending exchanges to the client.
const POPULATE = [
  { path: 'requesterId', select: 'name profileImage' },
  { path: 'receiverId', select: 'name profileImage' },
  { path: 'offeredSkill', select: 'name' },
  { path: 'requestedSkill', select: 'name' },
];

// Loads an exchange and checks the user is one of its two people.
async function findForParty(userId, exchangeId) {
  const exchange = await Exchange.findById(exchangeId);
  if (!exchange) throw new ApiError(404, 'Exchange not found');

  const isRequester = exchange.requesterId.equals(userId);
  const isReceiver = exchange.receiverId.equals(userId);
  if (!isRequester && !isReceiver) throw new ApiError(403, 'This exchange is not yours');

  return {
    exchange,
    isRequester,
    otherUserId: isRequester ? exchange.receiverId : exchange.requesterId,
  };
}

async function createExchange(requesterId, data) {
  const { receiverId, requestedSkill, offeredSkill } = data;
  if (requesterId.equals(receiverId)) {
    throw new ApiError(400, 'You cannot send an exchange request to yourself');
  }

  const receiver = await User.findOne({ _id: receiverId, status: 'ACTIVE' });
  if (!receiver) throw new ApiError(404, 'Member not found');

  const receiverTeachesIt = await UserSkill.exists({
    userId: receiverId,
    skillId: requestedSkill,
    type: 'OFFER',
  });
  if (!receiverTeachesIt) throw new ApiError(400, 'This member does not offer that skill');

  if (offeredSkill) {
    const iTeachIt = await UserSkill.exists({
      userId: requesterId,
      skillId: offeredSkill,
      type: 'OFFER',
    });
    if (!iTeachIt) throw new ApiError(400, 'Add the skill you offer to your profile first');
  }

  const alreadyPending = await Exchange.exists({
    requesterId,
    receiverId,
    requestedSkill,
    status: 'PENDING',
  });
  if (alreadyPending) throw new ApiError(409, 'You already have a pending request for this skill');

  const exchange = await Exchange.create({
    ...data,
    requesterId,
    offeredSkill: offeredSkill || null,
  });

  await notify({
    userId: receiverId,
    type: 'EXCHANGE_REQUEST',
    message: 'You have a new skill exchange request',
    link: '/exchanges',
    relatedEntityId: exchange._id,
  });
  return exchange.populate(POPULATE);
}

async function listExchanges(userId, { box, status, page, limit }) {
  const filter = {};
  if (box === 'sent') filter.requesterId = userId;
  else if (box === 'received') filter.receiverId = userId;
  else filter.$or = [{ requesterId: userId }, { receiverId: userId }];
  if (status) filter.status = status;

  const [items, total] = await Promise.all([
    Exchange.find(filter)
      .populate(POPULATE)
      .sort({ updatedAt: -1 })
      .skip(getSkip({ page, limit }))
      .limit(limit),
    Exchange.countDocuments(filter),
  ]);
  return pageResult(items, total, { page, limit });
}

async function getExchange(userId, exchangeId) {
  const { exchange } = await findForParty(userId, exchangeId);
  return exchange.populate(POPULATE);
}

async function updateStatus(userId, exchangeId, newStatus) {
  const { isRequester, otherUserId } = await findForParty(userId, exchangeId);

  if (newStatus === 'CANCELLED' && !isRequester) {
    throw new ApiError(403, 'Only the person who sent the request can cancel it');
  }
  if (newStatus !== 'CANCELLED' && isRequester) {
    throw new ApiError(403, 'Only the person who received the request can accept or reject it');
  }

  // The status filter makes this safe against double clicks: only a PENDING
  // exchange can change, so the second click finds nothing and gets 409.
  const updated = await Exchange.findOneAndUpdate(
    { _id: exchangeId, status: 'PENDING' },
    { status: newStatus },
    { returnDocument: 'after' },
  );
  if (!updated) throw new ApiError(409, 'This request is no longer pending');

  await notify({
    userId: otherUserId,
    type: 'EXCHANGE_UPDATE',
    message: `Your skill exchange request was ${newStatus.toLowerCase()}`,
    link: '/exchanges',
    relatedEntityId: updated._id,
  });
  return updated.populate(POPULATE);
}

async function confirmCompletion(userId, exchangeId) {
  const { exchange, isRequester, otherUserId } = await findForParty(userId, exchangeId);
  if (exchange.status !== 'ACCEPTED') {
    throw new ApiError(409, 'Only accepted exchanges can be marked as completed');
  }

  // Step 1: record this person's confirmation.
  const myFlag = isRequester ? 'requesterConfirmed' : 'receiverConfirmed';
  let updated = await Exchange.findOneAndUpdate(
    { _id: exchangeId, status: 'ACCEPTED' },
    { $set: { [myFlag]: true } },
    { returnDocument: 'after' },
  );
  if (!updated) throw new ApiError(409, 'This exchange can no longer be completed');

  // Step 2: if both have confirmed, the exchange is complete.
  if (updated.requesterConfirmed && updated.receiverConfirmed) {
    updated =
      (await Exchange.findOneAndUpdate(
        { _id: exchangeId, status: 'ACCEPTED' },
        { status: 'COMPLETED' },
        { returnDocument: 'after' },
      )) || updated;
  }

  await notify({
    userId: otherUserId,
    type: 'EXCHANGE_UPDATE',
    message:
      updated.status === 'COMPLETED'
        ? 'Your skill exchange is complete. Leave feedback!'
        : 'Your exchange partner marked the exchange as completed',
    link: '/exchanges',
    relatedEntityId: updated._id,
  });
  return updated.populate(POPULATE);
}

async function addFeedback(userId, exchangeId, { rating, comment }) {
  const { exchange } = await findForParty(userId, exchangeId);
  if (exchange.status !== 'COMPLETED') {
    throw new ApiError(409, 'You can leave feedback after the exchange is completed');
  }

  // Only adds the feedback if this user hasn't left any yet.
  const updated = await Exchange.findOneAndUpdate(
    { _id: exchangeId, 'feedback.fromUserId': { $ne: userId } },
    { $push: { feedback: { fromUserId: userId, rating, comment } } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!updated) throw new ApiError(409, 'You have already left feedback for this exchange');
  return updated.populate(POPULATE);
}

module.exports = {
  createExchange,
  listExchanges,
  getExchange,
  updateStatus,
  confirmCompletion,
  addFeedback,
};
