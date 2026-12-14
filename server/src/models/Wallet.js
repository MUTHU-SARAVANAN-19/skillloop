const mongoose = require('mongoose');

// Each user has exactly one wallet. Only wallet.service.js changes the balance.
const walletSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    balance: { type: Number, default: 0, min: [0, 'Balance cannot be negative'] },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Wallet', walletSchema);
