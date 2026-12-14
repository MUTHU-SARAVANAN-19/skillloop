// Required workflows 1-5: register, login (right and wrong password),
// duplicate email, and protected-route access. Every test checks the real database.
const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const { User, Wallet, Transaction } = require('../src/models');
const testDb = require('./testDb');

const validUser = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  password: 'Secret123',
  confirmPassword: 'Secret123',
  bio: 'Java developer learning design',
  interests: ['Web', 'Design'],
};

const register = (data = validUser) => request(app).post('/api/auth/register').send(data);

beforeAll(testDb.connect);
afterEach(testDb.clear);
afterAll(testDb.close);

describe('1. Registration', () => {
  test('creates the user, a hashed password, a wallet and the welcome grant', async () => {
    const res = await register();

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('asha@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/skillloop_token=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);

    const saved = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash');
    expect(saved.passwordHash).not.toBe('Secret123');
    expect(await bcrypt.compare('Secret123', saved.passwordHash)).toBe(true);
    expect(saved.interests).toEqual(['web', 'design']);

    const wallet = await Wallet.findOne({ userId: saved._id });
    expect(wallet.balance).toBe(60);

    const grant = await Transaction.findOne({ receiverId: saved._id });
    expect(grant.type).toBe('WELCOME_GRANT');
    expect(grant.amount).toBe(60);
  });

  test('ignores a "role" field, so nobody can register as admin', async () => {
    const res = await register({ ...validUser, role: 'admin' });

    expect(res.status).toBe(201);
    const saved = await User.findOne({ email: validUser.email });
    expect(saved.role).toBe('user');
  });

  test('rejects invalid data with one message per field', async () => {
    const res = await register({
      name: 'A',
      email: 'not-an-email',
      password: 'weak',
      confirmPassword: 'different',
    });

    expect(res.status).toBe(400);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
    expect(await User.countDocuments()).toBe(0);
  });

  test('rejects a password confirmation that does not match', async () => {
    const res = await register({ ...validUser, confirmPassword: 'Secret124' });

    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('confirmPassword');
  });
});

describe('2-3. Login', () => {
  beforeEach(() => register());

  test('2. logs in with correct credentials and sets the cookie', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ASHA@example.com', password: 'Secret123' });

    expect(res.status).toBe(200);
    expect(res.body.data.user.name).toBe('Asha Rao');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.headers['set-cookie'][0]).toMatch(/skillloop_token=/);
  });

  test('3. rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'Wrong1234' });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  test('3. gives the same answer for an unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Secret123' });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  test('blocks a suspended user from logging in', async () => {
    await User.updateOne({ email: 'asha@example.com' }, { status: 'SUSPENDED' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'Secret123' });

    expect(res.status).toBe(403);
  });
});

describe('4. Duplicate email', () => {
  test('rejects the same email again, even in different case', async () => {
    await register();
    const res = await register({ ...validUser, email: 'Asha@Example.com' });

    expect(res.status).toBe(409);
    expect(res.body.errors[0].field).toBe('email');
    expect(await User.countDocuments()).toBe(1);
    expect(await Wallet.countDocuments()).toBe(1);
  });
});

describe('5. Protected route access', () => {
  test('refuses /me without a cookie', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('refuses a forged token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', 'skillloop_token=not.a.real.token');

    expect(res.status).toBe(401);
  });

  test('returns the user with a valid cookie, and refuses again after logout', async () => {
    const agent = request.agent(app); // keeps cookies between requests, like a browser
    await agent.post('/api/auth/register').send(validUser);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('asha@example.com');
    expect(me.body.data.user.passwordHash).toBeUndefined();

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(200);

    const after = await agent.get('/api/auth/me');
    expect(after.status).toBe(401);
  });

  test('a suspension takes effect immediately, even with a valid cookie', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(validUser);
    await User.updateOne({ email: validUser.email }, { status: 'SUSPENDED' });

    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(403);
  });
});

describe('Wallet', () => {
  test('a new user can read their wallet with 60 credits; a guest cannot', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(validUser);

    const res = await agent.get('/api/wallet');
    expect(res.status).toBe(200);
    expect(res.body.data.wallet.balance).toBe(60);

    expect((await request(app).get('/api/wallet')).status).toBe(401);
  });
});
