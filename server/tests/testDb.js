// Starts a real, temporary MongoDB for tests and cleans it between tests.
// It runs as a replica set, because transactions need one (same as Atlas).
// Set MONGODB_TEST_URI to use an existing replica set instead.
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const models = require('../src/models');

let replSet;

async function connect() {
  let uri = process.env.MONGODB_TEST_URI;
  if (!uri) {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    uri = replSet.getUri();
  }
  await mongoose.connect(uri, { dbName: `skillloop_test_${Date.now()}` });
  // Build all indexes now, so unique rules are active before the first test.
  await Promise.all(Object.values(models).map((model) => model.init()));
}

async function clear() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

async function close() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (replSet) await replSet.stop();
}

module.exports = { connect, clear, close };
