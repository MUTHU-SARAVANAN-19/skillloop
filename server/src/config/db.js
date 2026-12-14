// Connects to MongoDB. Called once from server.js before the app starts listening.
const mongoose = require('mongoose');

async function connectDB(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
}

module.exports = connectDB;
