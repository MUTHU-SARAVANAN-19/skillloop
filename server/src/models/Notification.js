const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: 'User', required: true }, // who receives it
    type: { type: String, required: true }, // e.g. HELP_OFFER, EXCHANGE_REQUEST
    message: { type: String, required: true, maxlength: 300 },
    relatedEntityId: { type: ObjectId, default: null },
    link: { type: String, default: '' }, // page to open in the client, e.g. /help/<id>
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
