// Administrator features. Every route using this is protected by requireAuth + requireAdmin.
// Note: there is deliberately no admin function that changes a wallet balance.
const User = require('../../models/User');
const Wallet = require('../../models/Wallet');
const Transaction = require('../../models/Transaction');
const HelpRequest = require('../../models/HelpRequest');
const Challenge = require('../../models/Challenge');
const Post = require('../../models/Post');
const Comment = require('../../models/Comment');
const Report = require('../../models/Report');
const ApiError = require('../../utils/ApiError');
const escapeRegex = require('../../utils/escapeRegex');
const { getSkip, pageResult } = require('../../utils/pagination');

async function getDashboard() {
  const [
    users,
    suspendedUsers,
    openHelpRequests,
    completedHelpRequests,
    openChallenges,
    posts,
    openReports,
    credits,
    recentUsers,
    recentHelpRequests,
    recentChallenges,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ status: 'SUSPENDED' }),
    HelpRequest.countDocuments({ status: 'OPEN' }),
    HelpRequest.countDocuments({ status: 'COMPLETED' }),
    Challenge.countDocuments({ status: 'OPEN' }),
    Post.countDocuments({ isRemoved: false }),
    Report.countDocuments({ status: 'OPEN' }),
    Wallet.aggregate([{ $group: { _id: null, total: { $sum: '$balance' } } }]),
    User.find().sort({ createdAt: -1 }).limit(5).select('name email createdAt'),
    HelpRequest.find().sort({ createdAt: -1 }).limit(5).populate('creatorId', 'name'),
    Challenge.find().sort({ createdAt: -1 }).limit(5).populate('creatorId', 'name'),
  ]);

  return {
    stats: {
      users,
      suspendedUsers,
      openHelpRequests,
      completedHelpRequests,
      openChallenges,
      posts,
      openReports,
      creditsInWallets: credits[0]?.total || 0,
    },
    recentUsers,
    recentHelpRequests,
    recentChallenges,
  };
}

async function listUsers({ q, status, role, page, limit }) {
  const filter = {};
  if (q) {
    const pattern = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ name: pattern }, { email: pattern }];
  }
  if (status) filter.status = status;
  if (role) filter.role = role;

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(getSkip({ page, limit })).limit(limit),
    User.countDocuments(filter),
  ]);
  return pageResult(items, total, { page, limit });
}

async function setUserStatus(adminId, userId, status) {
  if (adminId.equals(userId)) throw new ApiError(400, 'You cannot change your own account status');
  const user = await User.findByIdAndUpdate(userId, { status }, { returnDocument: 'after' });
  if (!user) throw new ApiError(404, 'User not found');
  return user;
}

async function listTransactions({ type, userId, page, limit }) {
  const filter = {};
  if (type) filter.type = type;
  if (userId) filter.$or = [{ senderId: userId }, { receiverId: userId }];

  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .populate('senderId', 'name email')
      .populate('receiverId', 'name email')
      .populate('relatedRequestId', 'title')
      .sort({ createdAt: -1 })
      .skip(getSkip({ page, limit }))
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);
  return pageResult(items, total, { page, limit });
}

// Loads a short preview of what was reported, so the admin can judge it.
async function getTargetPreview(report) {
  if (report.targetType === 'POST') {
    const post = await Post.findById(report.targetId).populate('userId', 'name');
    return post && { text: post.content, author: post.userId?.name, isRemoved: post.isRemoved };
  }
  if (report.targetType === 'COMMENT') {
    const comment = await Comment.findById(report.targetId).populate('userId', 'name');
    return (
      comment && {
        text: comment.content,
        author: comment.userId?.name,
        isRemoved: comment.isRemoved,
      }
    );
  }
  const user = await User.findById(report.targetId);
  return (
    user && {
      text: `User account: ${user.name} (${user.email})`,
      author: user.name,
      status: user.status,
    }
  );
}

async function listReports({ status, page, limit }) {
  const filter = status ? { status } : {};
  const [reports, total] = await Promise.all([
    Report.find(filter)
      .populate('reporterId', 'name')
      .populate('resolvedBy', 'name')
      .sort({ createdAt: -1 })
      .skip(getSkip({ page, limit }))
      .limit(limit),
    Report.countDocuments(filter),
  ]);
  const items = await Promise.all(
    reports.map(async (report) => ({ ...report.toJSON(), target: await getTargetPreview(report) })),
  );
  return pageResult(items, total, { page, limit });
}

// RESOLVED = the report was right: hide the post/comment, or suspend the user.
// DISMISSED = nothing wrong: leave the content as it is.
async function resolveReport(adminId, reportId, decision) {
  const report = await Report.findOne({ _id: reportId, status: 'OPEN' });
  if (!report) throw new ApiError(404, 'Open report not found');

  if (decision === 'RESOLVED') {
    if (report.targetType === 'POST') {
      await Post.updateOne({ _id: report.targetId }, { isRemoved: true });
    } else if (report.targetType === 'COMMENT') {
      const comment = await Comment.findOneAndUpdate(
        { _id: report.targetId, isRemoved: false },
        { isRemoved: true },
      );
      if (comment) await Post.updateOne({ _id: comment.postId }, { $inc: { commentCount: -1 } });
    } else if (!adminId.equals(report.targetId)) {
      await User.updateOne({ _id: report.targetId }, { status: 'SUSPENDED' });
    }
  }

  report.status = decision;
  report.resolvedBy = adminId;
  await report.save();
  return report;
}

module.exports = {
  getDashboard,
  listUsers,
  setUserStatus,
  listTransactions,
  listReports,
  resolveReport,
};
