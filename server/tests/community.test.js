// Workflows 14 (create a post) and 15 (add a comment), plus likes, reports,
// notifications and the SmartMatch endpoint against the real database.
const { Post, Report, Notification } = require('../src/models');
const { signUp, createSkill } = require('./helpers');
const testDb = require('./testDb');

beforeAll(testDb.connect);
afterEach(testDb.clear);
afterAll(testDb.close);

async function twoUsersAndAPost() {
  const asha = await signUp('Asha Rao', 'asha@example.com');
  const ben = await signUp('Ben Das', 'ben@example.com');
  const created = await asha.agent
    .post('/api/posts')
    .send({ content: 'Today I learned React hooks!', type: 'LEARNING' });
  return { asha, ben, created, postId: created.body.data.post._id };
}

describe('14. Creating a community post', () => {
  test('publishes a post that appears in the feed', async () => {
    const { ben, created } = await twoUsersAndAPost();
    expect(created.status).toBe(201);
    expect(created.body.data.post).toMatchObject({
      type: 'LEARNING',
      likeCount: 0,
      likedByMe: false,
    });

    const feed = await ben.agent.get('/api/posts');
    expect(feed.body.data.items).toHaveLength(1);
    expect(feed.body.data.items[0].userId.name).toBe('Asha Rao');
  });

  test('rejects an empty post', async () => {
    const asha = await signUp('Asha Rao', 'asha@example.com');
    expect((await asha.agent.post('/api/posts').send({ content: '   ' })).status).toBe(400);
  });

  test('only the author can delete a post, and it disappears from the feed', async () => {
    const { asha, ben, postId } = await twoUsersAndAPost();
    expect((await ben.agent.delete(`/api/posts/${postId}`)).status).toBe(403);
    expect((await asha.agent.delete(`/api/posts/${postId}`)).status).toBe(200);
    expect((await ben.agent.get('/api/posts')).body.data.items).toHaveLength(0);
    expect((await Post.findById(postId)).isRemoved).toBe(true);
  });
});

describe('15. Adding a comment', () => {
  test('adds a comment, counts it and notifies the author', async () => {
    const { asha, ben, postId } = await twoUsersAndAPost();

    const res = await ben.agent.post(`/api/posts/${postId}/comments`).send({ content: 'Nice!' });
    expect(res.status).toBe(201);

    const post = await asha.agent.get(`/api/posts/${postId}`);
    expect(post.body.data.post.commentCount).toBe(1);
    expect(post.body.data.comments[0].userId.name).toBe('Ben Das');
    expect(await Notification.countDocuments({ userId: asha.user._id, type: 'POST_COMMENT' })).toBe(
      1,
    );
  });
});

describe('Likes, reports and notifications', () => {
  test('liking twice counts once; unlike removes it', async () => {
    const { ben, postId } = await twoUsersAndAPost();
    await ben.agent.post(`/api/posts/${postId}/likes`);
    const second = await ben.agent.post(`/api/posts/${postId}/likes`);
    expect(second.body.data.post).toMatchObject({ likeCount: 1, likedByMe: true });

    const unliked = await ben.agent.delete(`/api/posts/${postId}/likes`);
    expect(unliked.body.data.post.likeCount).toBe(0);
  });

  test('a post can be reported once per user', async () => {
    const { ben, postId } = await twoUsersAndAPost();
    const report = { targetType: 'POST', targetId: postId, reason: 'This is spam advertising.' };
    expect((await ben.agent.post('/api/reports').send(report)).status).toBe(201);
    expect((await ben.agent.post('/api/reports').send(report)).status).toBe(409);
    expect(await Report.countDocuments()).toBe(1);
  });

  test('notifications list, unread count and mark all read', async () => {
    const { asha, ben, postId } = await twoUsersAndAPost();
    await ben.agent.post(`/api/posts/${postId}/likes`);

    const list = await asha.agent.get('/api/notifications');
    expect(list.body.data.unreadCount).toBe(1);

    await asha.agent.patch('/api/notifications/read-all');
    expect((await asha.agent.get('/api/notifications')).body.data.unreadCount).toBe(0);

    // Ben can't mark Asha's notification.
    const id = list.body.data.items[0]._id;
    expect((await ben.agent.patch(`/api/notifications/${id}/read`)).status).toBe(404);
  });
});

describe('SmartMatch endpoint', () => {
  test('recommends a mutual match with reasons', async () => {
    const asha = await signUp('Asha Rao', 'asha@example.com');
    const ben = await signUp('Ben Das', 'ben@example.com');
    const java = await createSkill('Java');
    const design = await createSkill('UI/UX Design', 'DESIGN');
    await asha.agent
      .post('/api/user-skills')
      .send({ skillId: java._id, type: 'OFFER', proficiencyLevel: 'ADVANCED' });
    await asha.agent.post('/api/user-skills').send({ skillId: design._id, type: 'WANT' });
    await ben.agent
      .post('/api/user-skills')
      .send({ skillId: design._id, type: 'OFFER', proficiencyLevel: 'EXPERT' });
    await ben.agent.post('/api/user-skills').send({ skillId: java._id, type: 'WANT' });

    const res = await asha.agent.get('/api/matches/people');
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0]).toMatchObject({ mutual: true });
    expect(res.body.data.items[0].user.name).toBe('Ben Das');
    expect(res.body.data.items[0].reasons[0]).toBe('Can teach you UI/UX Design (Expert)');
  });
});
