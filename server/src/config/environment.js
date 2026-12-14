// Loads settings from .env and checks the important ones when the app starts.
require('dotenv').config({ quiet: true });

function required(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing environment variable: ${name} (see .env.example)`);
    process.exit(1);
  }
  return value;
}

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 5000,
  MONGODB_URI: required('MONGODB_URI'),
  JWT_SECRET: required('JWT_SECRET'),
  JWT_EXPIRES_DAYS: Number(process.env.JWT_EXPIRES_DAYS) || 7,
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  COOKIE_NAME: process.env.COOKIE_NAME || 'skillloop_token',
  COOKIE_SAMESITE: process.env.COOKIE_SAMESITE || 'lax',
  BCRYPT_ROUNDS: Number(process.env.BCRYPT_ROUNDS) || 12,
  AUTH_RATE_LIMIT_MAX: Number(process.env.AUTH_RATE_LIMIT_MAX) || 10,
  WELCOME_GRANT_CREDITS: Number(process.env.WELCOME_GRANT_CREDITS ?? 60),
};

if (env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters long');
  process.exit(1);
}

env.isProduction = env.NODE_ENV === 'production';
env.isTest = env.NODE_ENV === 'test';

module.exports = env;
