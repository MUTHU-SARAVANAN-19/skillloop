// Workflow 16 on the real admin routes, plus suspension, moderation and the ledger.
const { User, Post } = require('../src/models');
const { signUp } = require('./helpers');
const testDb = require('./testDb');

beforeAll(testDb.connect);
afterEach(testDb.clear);
afterAll(testDb.close);

async function makeAdmin() {
  const admin = await signUp('Admin', 'admin@example.com');
  await User.updateOne({ _id: admin.user._id }, { role: 'admin' });
  return admin;
}

describe('16. Unauthorized admin access', () => {
  test('a normal user gets 403 on every admin route; an admin gets 200', async () => {
    const user = await signUp('Asha Rao', 'asha@example.com');
    const admin = await makeAdmin();

    for (const path of ['/dashboard', '/users', '/transactions', '/reports']) {
      expect((await user.agent.get(`/api/admin${path}`)).status).toBe(403);
      expect((await admin.agent.get(`/api/admin${path}`)).status).toBe(200);
    }
  });
});

describe('Admin features', () => {
  test('dashboard counts users and credits in wallets', async () => {
    const admin = await makeAdmin();
    await signUp('Asha Rao', 'asha@example.com');

    const res = await admin.agent.get('/api/admin/dashboard');
    expect(res.body.data.stats.users).toBe(2);
    expect(res.body.data.stats.creditsInWallets).toBe(120);
  });

  test('suspending a user blocks them immediately; admins cannot suspend themselves', async () => {
    const admin = await makeAdmin();
    const asha = await signUp('Asha Rao', 'asha@example.com');

    const res = await admin.agent
      .patch(`/api/admin/users/${asha.user._id}/status`)
      .send({ status: 'SUSPENDED' });
    expect(res.status).toBe(200);
    expect((await asha.agent.get('/api/auth/me')).status).toBe(403);

    const self = await admin.agent
      .patch(`/api/admin/users/${admin.user._id}/status`)
      .send({ status: 'SUSPENDED' });
    expect(self.status).toBe(400);
  });

  test('resolving a report hides the reported post', async () => {
    const admin = await makeAdmin();
    const asha = await signUp('Asha Rao', 'asha@example.com');
    const ben = await signUp('Ben Das', 'ben@example.com');
    const post = await asha.agent
      .post('/api/posts')
      .send({ content: 'Buy cheap followers here!!!' });
    const postId = post.body.data.post._id;
    await ben.agent
      .post('/api/reports')
      .send({ targetType: 'POST', targetId: postId, reason: 'Spam advertising post.' });

    const queue = await admin.agent.get('/api/admin/reports?status=OPEN');
    expect(queue.body.data.items[0].target.text).toBe('Buy cheap followers here!!!');

    const reportId = queue.body.data.items[0]._id;
    expect(
      (await admin.agent.patch(`/api/admin/reports/${reportId}`).send({ status: 'RESOLVED' }))
        .status,
    ).toBe(200);
    expect((await Post.findById(postId)).isRemoved).toBe(true);
  });

  test('the transaction ledger lists every welcome grant', async () => {
    const admin = await makeAdmin();
    await signUp('Asha Rao', 'asha@example.com');
    const res = await admin.agent.get('/api/admin/transactions?type=WELCOME_GRANT');
    expect(res.body.data.total).toBe(2);
  });
});
