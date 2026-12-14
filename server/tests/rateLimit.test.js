// The login rate limit: after too many failed attempts, the API answers 429.
// Lower the limit to 3 for this file only (set before the app is loaded).
process.env.AUTH_RATE_LIMIT_MAX = '3';

const request = require('supertest');
const app = require('../src/app');
const testDb = require('./testDb');

beforeAll(testDb.connect);
afterAll(testDb.close);

test('blocks login after 3 failed attempts', async () => {
  const attempt = () =>
    request(app).post('/api/auth/login').send({ email: 'x@example.com', password: 'Wrong1234' });

  for (let i = 0; i < 3; i += 1) {
    expect((await attempt()).status).toBe(401);
  }

  const blocked = await attempt();
  expect(blocked.status).toBe(429);
  expect(blocked.body.success).toBe(false);
});
