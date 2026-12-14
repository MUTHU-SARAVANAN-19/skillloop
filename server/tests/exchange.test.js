// Workflow 7: sending and accepting a skill exchange request, then completing it.
const { Exchange, Notification } = require('../src/models');
const { signUp, createSkill } = require('./helpers');
const testDb = require('./testDb');

beforeAll(testDb.connect);
afterEach(testDb.clear);
afterAll(testDb.close);

// Asha knows Java and wants UI/UX; Ben knows UI/UX and wants Java.
async function setUp() {
  const asha = await signUp('Asha Rao', 'asha@example.com');
  const ben = await signUp('Ben Das', 'ben@example.com');
  const java = await createSkill('Java');
  const design = await createSkill('UI/UX Design', 'DESIGN');

  await asha.agent
    .post('/api/user-skills')
    .send({ skillId: java._id, type: 'OFFER', proficiencyLevel: 'ADVANCED' });
  await ben.agent
    .post('/api/user-skills')
    .send({ skillId: design._id, type: 'OFFER', proficiencyLevel: 'EXPERT' });

  const sendRequest = () =>
    asha.agent.post('/api/exchanges').send({
      receiverId: ben.user._id,
      requestedSkill: design._id,
      offeredSkill: java._id,
      message: 'Java for design?',
    });

  return { asha, ben, java, design, sendRequest };
}

describe('7. Sending and accepting an exchange request', () => {
  test('full flow: send, accept, both confirm, feedback', async () => {
    const { asha, ben, sendRequest } = await setUp();

    const sent = await sendRequest();
    expect(sent.status).toBe(201);
    expect(sent.body.data.exchange.status).toBe('PENDING');
    expect(await Notification.countDocuments({ userId: ben.user._id })).toBe(1);
    const id = sent.body.data.exchange._id;

    const received = await ben.agent.get('/api/exchanges?box=received');
    expect(received.body.data.items).toHaveLength(1);

    const accepted = await ben.agent
      .patch(`/api/exchanges/${id}/status`)
      .send({ status: 'ACCEPTED' });
    expect(accepted.status).toBe(200);
    expect(accepted.body.data.exchange.status).toBe('ACCEPTED');

    const first = await asha.agent.post(`/api/exchanges/${id}/complete`);
    expect(first.body.data.exchange.status).toBe('ACCEPTED'); // still waiting for Ben

    const second = await ben.agent.post(`/api/exchanges/${id}/complete`);
    expect(second.body.data.exchange.status).toBe('COMPLETED');

    const feedback = await asha.agent.post(`/api/exchanges/${id}/feedback`).send({ rating: 5 });
    expect(feedback.status).toBe(201);
    const twice = await asha.agent.post(`/api/exchanges/${id}/feedback`).send({ rating: 4 });
    expect(twice.status).toBe(409);

    const profile = await asha.agent.get(`/api/users/${ben.user._id}`);
    expect(profile.body.data.rating).toEqual({ average: 5, count: 1 });
  });

  test('only the receiver accepts, only the requester cancels', async () => {
    const { asha, ben, sendRequest } = await setUp();
    const id = (await sendRequest()).body.data.exchange._id;

    expect(
      (await asha.agent.patch(`/api/exchanges/${id}/status`).send({ status: 'ACCEPTED' })).status,
    ).toBe(403);
    expect(
      (await ben.agent.patch(`/api/exchanges/${id}/status`).send({ status: 'CANCELLED' })).status,
    ).toBe(403);
    expect(
      (await asha.agent.patch(`/api/exchanges/${id}/status`).send({ status: 'CANCELLED' })).status,
    ).toBe(200);

    // Once cancelled it is no longer pending, so it can't be accepted.
    expect(
      (await ben.agent.patch(`/api/exchanges/${id}/status`).send({ status: 'ACCEPTED' })).status,
    ).toBe(409);
  });

  test('rejects a request for a skill the receiver does not offer', async () => {
    const { asha, ben, java } = await setUp();
    const res = await asha.agent
      .post('/api/exchanges')
      .send({ receiverId: ben.user._id, requestedSkill: java._id });
    expect(res.status).toBe(400);
  });

  test('blocks a second pending request for the same skill', async () => {
    const { sendRequest } = await setUp();
    await sendRequest();
    const again = await sendRequest();
    expect(again.status).toBe(409);
    expect(await Exchange.countDocuments()).toBe(1);
  });

  test('a stranger cannot see or change the exchange', async () => {
    const { sendRequest } = await setUp();
    const id = (await sendRequest()).body.data.exchange._id;
    const stranger = await signUp('Chitra Iyer', 'chitra@example.com');

    expect((await stranger.agent.get(`/api/exchanges/${id}`)).status).toBe(403);
    expect((await stranger.agent.post(`/api/exchanges/${id}/complete`)).status).toBe(403);
  });

  test('cannot complete an exchange that was not accepted', async () => {
    const { asha, sendRequest } = await setUp();
    const id = (await sendRequest()).body.data.exchange._id;
    expect((await asha.agent.post(`/api/exchanges/${id}/complete`)).status).toBe(409);
  });
});
