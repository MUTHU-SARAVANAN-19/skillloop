// Business logic for registering and logging in. No req/res here.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../../config/environment');
const User = require('../../models/User');
const ApiError = require('../../utils/ApiError');
const withTransaction = require('../../utils/withTransaction');
const walletService = require('../wallet/wallet.service');

async function registerUser(data) {
  const emailTaken = await User.exists({ email: data.email });
  if (emailTaken) {
    throw new ApiError(409, 'An account with this email already exists', [
      { field: 'email', message: 'This email is already registered' },
    ]);
  }

  const passwordHash = await bcrypt.hash(data.password, env.BCRYPT_ROUNDS);

  // The user and their wallet are created together: if one fails, neither is saved.
  return withTransaction(async (session) => {
    const [user] = await User.create(
      [
        {
          // Fields are listed one by one, so "role" can never come from the request.
          name: data.name,
          email: data.email,
          passwordHash,
          bio: data.bio,
          location: data.location,
          interests: data.interests,
        },
      ],
      { session },
    );
    await walletService.createWallet(user._id, session);
    return user;
  });
}

async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordOk = user && (await bcrypt.compare(password, user.passwordHash));

  // Same message for "no such email" and "wrong password", so attackers can't
  // find out which emails are registered.
  if (!passwordOk) throw new ApiError(401, 'Invalid email or password');
  if (user.status === 'SUSPENDED') throw new ApiError(403, 'This account has been suspended');

  return user;
}

// The token only stores the user's id. Role and status are read from the
// database on every request (see authMiddleware).
function createToken(user) {
  return jwt.sign({ userId: user._id.toString() }, env.JWT_SECRET, {
    expiresIn: `${env.JWT_EXPIRES_DAYS}d`,
  });
}

module.exports = { registerUser, loginUser, createToken };
