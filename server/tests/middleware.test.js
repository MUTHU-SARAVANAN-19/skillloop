// Required workflows 16 (unauthorized admin access) and 17 (invalid API requests).
// The real admin pages come in a later phase, so this builds a tiny test route
// that uses exactly the same middleware the admin routes will use.
const express = require('express');
const cookieParser = require('cookie-parser');
const request = require('supertest');
const app = require('../src/app');
const { User } = require('../src/models');
const requireAuth = require('../src/middleware/authMiddleware');
const requireAdmin = require('../src/middleware/adminMiddleware');
const { validate, idParamSchema } = require('../src/middleware/validationMiddleware');
const { errorHandler } = require('../src/middleware/errorMiddleware');
const testDb = require('./testDb');

// A mini app with one admin-only route and one route that takes an :id.
const testApp = express();
testApp.use(cookieParser());
testApp.get('/admin-only', requireAuth, requireAdmin, (req, res) => res.json({ success: true }));
testApp.get('/items/:id', validate({ params: idParamSchema }), (req, res) =>
  res.json({ success: true, id: req.validated.params.id }),
);
testApp.use(errorHandler);

const user = {
  name: 'Ravi Kumar',
  email: 'ravi@example.com',
  password: 'Secret123',
  confirmPassword: 'Secret123',
};

// Registers through the real API and copies the login cookie for the mini app.
async function loginCookie() {
  const res = await request(app).post('/api/auth/register').send(user);
  return res.headers['set-cookie'][0].split(';')[0];
}

beforeAll(testDb.connect);
afterEach(testDb.clear);
afterAll(testDb.close);

describe('16. Unauthorized admin access', () => {
  test('a guest gets 401', async () => {
    const res = await request(testApp).get('/admin-only');
    expect(res.status).toBe(401);
  });

  test('a normal user gets 403', async () => {
    const cookie = await loginCookie();
    const res = await request(testApp).get('/admin-only').set('Cookie', cookie);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Administrator access required');
  });

  test('an admin gets through', async () => {
    const cookie = await loginCookie();
    await User.updateOne({ email: user.email }, { role: 'admin' });

    const res = await request(testApp).get('/admin-only').set('Cookie', cookie);
    expect(res.status).toBe(200);
  });
});

describe('17. Invalid API requests', () => {
  test('an invalid id returns 400 with a clear message', async () => {
    const res = await request(testApp).get('/items/not-an-id');

    expect(res.status).toBe(400);
    expect(res.body.errors[0]).toEqual({ field: 'id', message: 'Invalid id' });
  });

  test('a valid id passes validation', async () => {
    const res = await request(testApp).get('/items/507f1f77bcf86cd799439011');
    expect(res.status).toBe(200);
  });

  test('a body that is not valid JSON returns 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Request body is not valid JSON');
  });

  test('an unknown route returns 404 JSON', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe('Health check', () => {
  test('reports the database as connected', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.data.database).toBe('connected');
  });
});
