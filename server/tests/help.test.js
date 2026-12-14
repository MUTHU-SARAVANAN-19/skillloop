// Workflows 8 (create and accept a help request), 9 (complete it and move credits)
// and 18 (a credit operation can't happen twice).
const { Wallet, Transaction, HelpOffer } = require('../src/models');
const { signUp } = require('./helpers');
const testDb = require('./testDb');

beforeAll(testDb.connect);
afterEach(testDb.clear);
afterAll(testDb.close);

const balanceOf = async (user) => (await Wallet.findOne({ userId: user._id })).balance;

const request30min = {
  title: 'Debug my Java program',
  description: 'My Java program throws a NullPointerException when reading a file.',
  category: 'PROGRAMMING',
  estimatedMinutes: 30,
};

// Asha asks for help, Ben and Chitra offer, Asha accepts Ben.
async function setUp() {
  const asha = await signUp('Asha Rao', 'asha@example.com');
  const ben = await signUp('Ben Das', 'ben@example.com');
  const chitra = await signUp('Chitra Iyer', 'chitra@example.com');

  const created = await asha.agent.post('/api/help-requests').send(request30min);
  const id = created.body.data.helpRequest._id;
  const benOffer = await ben.agent
    .post(`/api/help-requests/${id}/offers`)
    .send({ message: 'I can help' });
  await chitra.agent.post(`/api/help-requests/${id}/offers`).send({ message: 'Me too' });

  return { asha, ben, chitra, id, created, benOfferId: benOffer.body.data.offer._id };
}

describe('8. Creating and accepting a help request', () => {
  test('creating a request holds the credits', async () => {
    const { asha, created } = await setUp();

    expect(created.status).toBe(201);
    expect(created.body.data.helpRequest.status).toBe('OPEN');
    expect(await balanceOf(asha.user)).toBe(30); // 60 - 30 held

    const wallet = await asha.agent.get('/api/wallet');
    expect(wallet.body.data.wallet).toMatchObject({ balance: 30, held: 30 });
    expect(await Transaction.countDocuments({ type: 'HELP_HOLD' })).toBe(1);
  });

  test('accepting one offer starts the work and rejects the others', async () => {
    const { asha, ben, id, benOfferId } = await setUp();

    const res = await asha.agent
      .patch(`/api/help-offers/${benOfferId}/status`)
      .send({ status: 'ACCEPTED' });
    expect(res.status).toBe(200);

    const detail = await asha.agent.get(`/api/help-requests/${id}`);
    expect(detail.body.data.helpRequest.status).toBe('IN_PROGRESS');
    expect(detail.body.data.helpRequest.helperId._id).toBe(String(ben.user._id));
    const statuses = detail.body.data.offers.map((o) => o.status).sort();
    expect(statuses).toEqual(['ACCEPTED', 'REJECTED']);
  });

  test('cannot request more credits than you have, and nothing is saved', async () => {
    const asha = await signUp('Asha Rao', 'asha@example.com');
    await asha.agent.post('/api/help-requests').send({ ...request30min, estimatedMinutes: 50 });

    const tooMuch = await asha.agent
      .post('/api/help-requests')
      .send({ ...request30min, estimatedMinutes: 20 });
    expect(tooMuch.status).toBe(422);
    expect(await balanceOf(asha.user)).toBe(10);
    expect(await Transaction.countDocuments({ type: 'HELP_HOLD' })).toBe(1);
  });

  test('you cannot offer help on your own request, or twice', async () => {
    const { asha, ben, id } = await setUp();
    expect((await asha.agent.post(`/api/help-requests/${id}/offers`).send({})).status).toBe(400);
    expect((await ben.agent.post(`/api/help-requests/${id}/offers`).send({})).status).toBe(409);
  });

  test('only the creator can accept an offer', async () => {
    const { chitra, benOfferId } = await setUp();
    const res = await chitra.agent
      .patch(`/api/help-offers/${benOfferId}/status`)
      .send({ status: 'ACCEPTED' });
    expect(res.status).toBe(403);
    expect((await HelpOffer.findById(benOfferId)).status).toBe('PENDING');
  });
});

describe('9. Completing assistance and recording credits', () => {
  test('helper marks done, creator confirms, helper receives the credits', async () => {
    const { asha, ben, id, benOfferId } = await setUp();
    await asha.agent.patch(`/api/help-offers/${benOfferId}/status`).send({ status: 'ACCEPTED' });

    // The creator can't confirm before the helper marks the work done.
    expect((await asha.agent.post(`/api/help-requests/${id}/complete`)).status).toBe(409);

    const done = await ben.agent.post(`/api/help-requests/${id}/mark-done`);
    expect(done.body.data.helpRequest.status).toBe('AWAITING_CONFIRMATION');

    const confirmed = await asha.agent.post(`/api/help-requests/${id}/complete`);
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data.helpRequest.status).toBe('COMPLETED');

    expect(await balanceOf(asha.user)).toBe(30);
    expect(await balanceOf(ben.user)).toBe(90); // 60 + 30 earned

    const release = await Transaction.findOne({ type: 'HELP_RELEASE' });
    expect(release.amount).toBe(30);
    expect(release.senderId.equals(asha.user._id)).toBe(true);
    expect(release.receiverId.equals(ben.user._id)).toBe(true);

    const ledger = await ben.agent.get('/api/wallet/transactions');
    expect(ledger.body.data.items.map((t) => t.type)).toEqual(['HELP_RELEASE', 'WELCOME_GRANT']);
  });

  test('cancelling refunds the held credits', async () => {
    const { asha, id } = await setUp();

    const res = await asha.agent.post(`/api/help-requests/${id}/cancel`);
    expect(res.status).toBe(200);
    expect(await balanceOf(asha.user)).toBe(60);
    expect(await Transaction.countDocuments({ type: 'HELP_REFUND' })).toBe(1);

    // A second cancel changes nothing.
    expect((await asha.agent.post(`/api/help-requests/${id}/cancel`)).status).toBe(409);
    expect(await balanceOf(asha.user)).toBe(60);
  });

  test('a request awaiting confirmation can no longer be cancelled', async () => {
    const { asha, ben, id, benOfferId } = await setUp();
    await asha.agent.patch(`/api/help-offers/${benOfferId}/status`).send({ status: 'ACCEPTED' });
    await ben.agent.post(`/api/help-requests/${id}/mark-done`);

    expect((await asha.agent.post(`/api/help-requests/${id}/cancel`)).status).toBe(409);
  });
});

describe('18. Credit transaction duplication prevention', () => {
  test('two confirmations at the same moment pay the helper only once', async () => {
    const { asha, ben, id, benOfferId } = await setUp();
    await asha.agent.patch(`/api/help-offers/${benOfferId}/status`).send({ status: 'ACCEPTED' });
    await ben.agent.post(`/api/help-requests/${id}/mark-done`);

    const [first, second] = await Promise.all([
      asha.agent.post(`/api/help-requests/${id}/complete`),
      asha.agent.post(`/api/help-requests/${id}/complete`),
    ]);

    expect([first.status, second.status].sort()).toEqual([200, 409]);
    expect(await balanceOf(ben.user)).toBe(90);
    expect(await Transaction.countDocuments({ type: 'HELP_RELEASE' })).toBe(1);
  });

  test('confirming again later does nothing', async () => {
    const { asha, ben, id, benOfferId } = await setUp();
    await asha.agent.patch(`/api/help-offers/${benOfferId}/status`).send({ status: 'ACCEPTED' });
    await ben.agent.post(`/api/help-requests/${id}/mark-done`);
    await asha.agent.post(`/api/help-requests/${id}/complete`);

    expect((await asha.agent.post(`/api/help-requests/${id}/complete`)).status).toBe(409);
    expect(await balanceOf(ben.user)).toBe(90);
  });
});
