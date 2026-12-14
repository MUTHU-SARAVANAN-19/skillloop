// Workflow 6 (adding and removing skills) plus profiles, member search and password change.
const request = require('supertest');
const app = require('../src/app');
const { User, UserSkill } = require('../src/models');
const { signUp, createSkill } = require('./helpers');
const testDb = require('./testDb');

beforeAll(testDb.connect);
afterEach(testDb.clear);
afterAll(testDb.close);

describe('6. Adding and removing skills', () => {
  test('adds an offered and a wanted skill, then removes one', async () => {
    const { agent, user } = await signUp('Asha Rao', 'asha@example.com');
    const java = await createSkill('Java');
    const design = await createSkill('UI/UX Design', 'DESIGN');

    const offer = await agent
      .post('/api/user-skills')
      .send({ skillId: java._id, type: 'OFFER', proficiencyLevel: 'ADVANCED' });
    expect(offer.status).toBe(201);

    const want = await agent.post('/api/user-skills').send({ skillId: design._id, type: 'WANT' });
    expect(want.status).toBe(201);

    const mine = await agent.get('/api/user-skills/me');
    expect(mine.body.data.skills.offers[0]).toMatchObject({
      name: 'Java',
      proficiencyLevel: 'ADVANCED',
    });
    expect(mine.body.data.skills.wants[0].name).toBe('UI/UX Design');

    const removed = await agent.delete(`/api/user-skills/${offer.body.data.skill._id}`);
    expect(removed.status).toBe(200);
    expect(await UserSkill.countDocuments({ userId: user._id })).toBe(1);
  });

  test('an offered skill needs a level, and the same skill cannot be added twice', async () => {
    const { agent } = await signUp('Asha Rao', 'asha@example.com');
    const java = await createSkill('Java');

    const noLevel = await agent.post('/api/user-skills').send({ skillId: java._id, type: 'OFFER' });
    expect(noLevel.status).toBe(400);
    expect(noLevel.body.errors[0].field).toBe('proficiencyLevel');

    await agent.post('/api/user-skills').send({ skillId: java._id, type: 'WANT' });
    const again = await agent.post('/api/user-skills').send({ skillId: java._id, type: 'WANT' });
    expect(again.status).toBe(409);
  });

  test("a user cannot delete someone else's skill", async () => {
    const asha = await signUp('Asha Rao', 'asha@example.com');
    const ben = await signUp('Ben Das', 'ben@example.com');
    const java = await createSkill('Java');
    const added = await asha.agent
      .post('/api/user-skills')
      .send({ skillId: java._id, type: 'WANT' });

    const res = await ben.agent.delete(`/api/user-skills/${added.body.data.skill._id}`);
    expect(res.status).toBe(404);
    expect(await UserSkill.countDocuments()).toBe(1);
  });

  test('adding an existing catalogue skill returns it instead of a duplicate', async () => {
    const { agent } = await signUp('Asha Rao', 'asha@example.com');
    await createSkill('React');

    const res = await agent.post('/api/skills').send({ name: ' react ', category: 'PROGRAMMING' });
    expect(res.status).toBe(200);
    expect(res.body.data.skill.name).toBe('React');
  });
});

describe('Profiles', () => {
  test('updates allowed fields and ignores role, status and email', async () => {
    const { agent, user } = await signUp('Asha Rao', 'asha@example.com');

    const res = await agent.put('/api/users/me').send({
      bio: 'Java developer',
      availability: ['WEEKDAY_EVENING'],
      role: 'admin',
      status: 'ACTIVE',
      email: 'hacker@example.com',
    });

    expect(res.status).toBe(200);
    const saved = await User.findById(user._id);
    expect(saved.bio).toBe('Java developer');
    expect(saved.availability).toEqual(['WEEKDAY_EVENING']);
    expect(saved.role).toBe('user');
    expect(saved.email).toBe('asha@example.com');
  });

  test('a public profile hides the email address', async () => {
    const asha = await signUp('Asha Rao', 'asha@example.com');
    const ben = await signUp('Ben Das', 'ben@example.com');

    const res = await asha.agent.get(`/api/users/${ben.user._id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.name).toBe('Ben Das');
    expect(res.body.data.user.email).toBeUndefined();
  });

  test('changes the password only with the correct current password', async () => {
    const { agent } = await signUp('Asha Rao', 'asha@example.com');
    const change = (currentPassword) =>
      agent
        .put('/api/users/me/password')
        .send({ currentPassword, newPassword: 'NewSecret456', confirmPassword: 'NewSecret456' });

    expect((await change('Wrong1234')).status).toBe(400);
    expect((await change('Secret123')).status).toBe(200);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'NewSecret456' });
    expect(login.status).toBe(200);
  });
});

describe('Member search', () => {
  test('finds members who offer a skill, never including yourself', async () => {
    const asha = await signUp('Asha Rao', 'asha@example.com');
    const ben = await signUp('Ben Das', 'ben@example.com');
    await signUp('Chitra Iyer', 'chitra@example.com');
    const design = await createSkill('UI/UX Design', 'DESIGN');

    await ben.agent
      .post('/api/user-skills')
      .send({ skillId: design._id, type: 'OFFER', proficiencyLevel: 'EXPERT' });
    await asha.agent
      .post('/api/user-skills')
      .send({ skillId: design._id, type: 'OFFER', proficiencyLevel: 'BEGINNER' });

    const res = await asha.agent.get(`/api/users?skill=${design._id}&type=OFFER`);
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(1);
    expect(res.body.data.items[0].name).toBe('Ben Das');
    expect(res.body.data.items[0].skills.offers[0].name).toBe('UI/UX Design');
  });
});
