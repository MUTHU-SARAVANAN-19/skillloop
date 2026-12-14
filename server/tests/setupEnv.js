// Settings used only by tests. The real database URI comes from tests/testDb.js.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://set-by-test-db'; // not used: tests connect in testDb.js
process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
process.env.BCRYPT_ROUNDS = '4'; // fast hashing in tests only
process.env.AUTH_RATE_LIMIT_MAX = '1000'; // rateLimit.test.js lowers this
process.env.WELCOME_GRANT_CREDITS = '60';
