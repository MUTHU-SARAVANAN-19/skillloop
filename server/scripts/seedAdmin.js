// Creates the first administrator from ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in .env.
// Registration can never create an admin, so this script is the only way.
// Usage: npm run seed:admin
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const env = require('../src/config/environment');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const withTransaction = require('../src/utils/withTransaction');
const walletService = require('../src/modules/wallet/wallet.service');

async function seedAdmin() {
  const { ADMIN_NAME = 'SkillLoop Admin', ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first');
  }

  await connectDB(env.MONGODB_URI);
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });

  if (existing) {
    existing.role = 'admin';
    await existing.save();
    console.log(`Existing user ${email} is now an admin`);
  } else {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, env.BCRYPT_ROUNDS);
    await withTransaction(async (session) => {
      const [admin] = await User.create(
        [{ name: ADMIN_NAME, email, passwordHash, role: 'admin' }],
        { session },
      );
      await walletService.createWallet(admin._id, session);
    });
    console.log(`Admin created: ${email}`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
