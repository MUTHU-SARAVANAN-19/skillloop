module.exports = {
  testEnvironment: 'node',
  setupFiles: ['./tests/setupEnv.js'], // test settings, loaded before each test file
  testTimeout: 60000, // the first run downloads MongoDB, which can take a while
};
