const mongoose = require('mongoose');
const { TRANSACTION_TYPES } = require('../constants/enums');

const { ObjectId } = mongoose.Schema.Types;

// One line in the credit ledger. Entries are only ever added, never edited.
const transactionSchema = new mongoose.Schema(
  {
    senderId: { type: ObjectId, ref: 'User', default: null }, // null = the system (e.g. welcome grant)
    receiverId: { type: ObjectId, ref: 'User', default: null }, // null = credits held for a request
    amount: { type: Number, required: true, min: 1 },
    type: { type: String, enum: TRANSACTION_TYPES, required: true },
    description: { type: String, trim: true, maxlength: 200, default: '' },
    relatedRequestId: { type: ObjectId, ref: 'HelpRequest', default: null },
    // A unique label for each credit operation, e.g. "help:<id>:release".
    // The unique index makes it impossible to record the same operation twice.
    idempotencyKey: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

transactionSchema.index({ senderId: 1, createdAt: -1 });
transactionSchema.index({ receiverId: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
