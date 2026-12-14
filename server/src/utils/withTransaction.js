// Runs several database writes as one unit: either all are saved, or none.
// We use it whenever credits move, so a wallet can never be left half-updated.
const mongoose = require('mongoose');

async function withTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

module.exports = withTransaction;
