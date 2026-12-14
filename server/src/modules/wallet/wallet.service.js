// The only place in the app that changes wallet balances.
// Every change also writes a ledger entry (Transaction) with a unique
// idempotencyKey, so the same operation can never be recorded twice.
// The hold/release/refund functions must run inside a transaction (session).
const env = require('../../config/environment');
const Wallet = require('../../models/Wallet');
const Transaction = require('../../models/Transaction');
const HelpRequest = require('../../models/HelpRequest');
const ApiError = require('../../utils/ApiError');
const { getSkip, pageResult } = require('../../utils/pagination');

// Writes one ledger entry.
function record(entry, session) {
  return Transaction.create([entry], { session });
}

// Creates a user's wallet with the welcome grant. Runs together with creating the user.
async function createWallet(userId, session) {
  const amount = env.WELCOME_GRANT_CREDITS;
  await Wallet.create([{ userId, balance: amount }], { session });

  if (amount > 0) {
    await record(
      {
        senderId: null, // from the system
        receiverId: userId,
        amount,
        type: 'WELCOME_GRANT',
        description: 'Welcome to SkillLoop',
        idempotencyKey: `welcome:${userId}`,
      },
      session,
    );
  }
}

// Takes credits from the requester when they post a help request.
async function holdCredits({ userId, amount, helpRequest, session }) {
  // Only matches if the balance is big enough, so it can never go below zero.
  const result = await Wallet.updateOne(
    { userId, balance: { $gte: amount } },
    { $inc: { balance: -amount } },
    { session },
  );
  if (result.modifiedCount === 0) {
    throw new ApiError(422, `Not enough credits. This request needs ${amount} credits.`);
  }

  await record(
    {
      senderId: userId,
      receiverId: null, // held, not yet paid to anyone
      amount,
      type: 'HELP_HOLD',
      description: `Held for: ${helpRequest.title}`,
      relatedRequestId: helpRequest._id,
      idempotencyKey: `help:${helpRequest._id}:hold`,
    },
    session,
  );
}

// Pays the held credits to the helper when the requester confirms the help.
async function releaseCredits({ helpRequest, amount, session }) {
  await Wallet.updateOne(
    { userId: helpRequest.helperId },
    { $inc: { balance: amount } },
    { session },
  );
  await record(
    {
      senderId: helpRequest.creatorId,
      receiverId: helpRequest.helperId,
      amount,
      type: 'HELP_RELEASE',
      description: `Help given: ${helpRequest.title}`,
      relatedRequestId: helpRequest._id,
      idempotencyKey: `help:${helpRequest._id}:release`,
    },
    session,
  );
}

// Gives the held credits back when a help request is cancelled.
async function refundCredits({ helpRequest, amount, session }) {
  await Wallet.updateOne(
    { userId: helpRequest.creatorId },
    { $inc: { balance: amount } },
    { session },
  );
  await record(
    {
      senderId: null,
      receiverId: helpRequest.creatorId,
      amount,
      type: 'HELP_REFUND',
      description: `Refund: ${helpRequest.title}`,
      relatedRequestId: helpRequest._id,
      idempotencyKey: `help:${helpRequest._id}:refund`,
    },
    session,
  );
}

// Balance plus the credits currently held for the user's open help requests.
async function getWallet(userId) {
  const wallet = await Wallet.findOne({ userId }).select('balance updatedAt');
  if (!wallet) throw new ApiError(404, 'Wallet not found');

  const [held] = await HelpRequest.aggregate([
    { $match: { creatorId: userId, creditsHeld: { $gt: 0 } } },
    { $group: { _id: null, total: { $sum: '$creditsHeld' } } },
  ]);
  return { balance: wallet.balance, held: held?.total || 0, updatedAt: wallet.updatedAt };
}

// The user's ledger: every entry where they sent or received credits.
async function listTransactions(userId, { type, page, limit }) {
  const filter = { $or: [{ senderId: userId }, { receiverId: userId }] };
  if (type) filter.type = type;

  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .populate('senderId', 'name')
      .populate('receiverId', 'name')
      .populate('relatedRequestId', 'title')
      .sort({ createdAt: -1 })
      .skip(getSkip({ page, limit }))
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);
  return pageResult(items, total, { page, limit });
}

module.exports = {
  createWallet,
  holdCredits,
  releaseCredits,
  refundCredits,
  getWallet,
  listTransactions,
};
