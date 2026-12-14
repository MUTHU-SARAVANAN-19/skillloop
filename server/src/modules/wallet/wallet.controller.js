const sendSuccess = require('../../utils/ApiResponse');
const walletService = require('./wallet.service');

async function getMyWallet(req, res) {
  const wallet = await walletService.getWallet(req.user._id);
  sendSuccess(res, 200, 'Wallet', { wallet });
}

async function getMyTransactions(req, res) {
  const result = await walletService.listTransactions(req.user._id, req.validated.query);
  sendSuccess(res, 200, 'Transactions', result);
}

module.exports = { getMyWallet, getMyTransactions };
