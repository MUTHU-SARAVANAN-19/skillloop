// Workflows 10 (create a challenge), 11 (apply), 12 (accept an application)
// and 13 (create and assign a task).
const { Team, Task } = require('../src/models');
const { signUp, createSkill } = require('./helpers');
const testDb = require('./testDb');

beforeAll(testDb.connect);
afterEach(testDb.clear);
afterAll(testDb.close);

async function setUp(maxTeamSize = 5) {
  const owner = await signUp('Asha Rao', 'asha@example.com');
  const ben = await signUp('Ben Das', 'ben@example.com');
  const react = await createSkill('React');
  const node = await createSkill('Node.js');

  const created = await owner.agent.post('/api/challenges').send({
    title: 'Food donation platform',
    description: 'Build a platform that connects surplus food donors with NGOs nearby.',
    requiredSkills: [react._id, node._id],
    expectedOutcomes: 'A working MVP',
    category: 'PROGRAMMING',
    maxTeamSize,
  });
  return { owner, ben, created, id: created.body.data.challenge._id };
}

describe('10. Creating a challenge', () => {
  test('creates the challenge and a team with the creator as owner', async () => {
    const { owner, created, id } = await setUp();

    expect(created.status).toBe(201);
    expect(created.body.data.challenge.requiredSkills).toHaveLength(2);

    const team = await Team.findOne({ challengeId: id });
    expect(team.members).toHaveLength(1);
    expect(team.members[0].role).toBe('OWNER');
    expect(team.members[0].userId.equals(owner.user._id)).toBe(true);
  });

  test('rejects a challenge without required skills', async () => {
    const owner = await signUp('Asha Rao', 'asha@example.com');
    const res = await owner.agent.post('/api/challenges').send({
      title: 'Food donation platform',
      description: 'Build a platform that connects surplus food donors with NGOs nearby.',
      requiredSkills: [],
      category: 'PROGRAMMING',
    });
    expect(res.status).toBe(400);
  });
});

describe('11-12. Applying and accepting', () => {
  test('a member applies once; the creator accepts and they join the team', async () => {
    const { owner, ben, id } = await setUp();

    const applied = await ben.agent
      .post(`/api/challenges/${id}/applications`)
      .send({ message: 'I know React' });
    expect(applied.status).toBe(201);
    expect((await ben.agent.post(`/api/challenges/${id}/applications`).send({})).status).toBe(409);
    expect((await owner.agent.post(`/api/challenges/${id}/applications`).send({})).status).toBe(
      400,
    );

    const list = await owner.agent.get(`/api/challenges/${id}/applications`);
    expect(list.body.data.applications).toHaveLength(1);

    const appId = applied.body.data.application._id;
    expect(
      (await ben.agent.patch(`/api/applications/${appId}/status`).send({ status: 'ACCEPTED' }))
        .status,
    ).toBe(403);
    const accepted = await owner.agent
      .patch(`/api/applications/${appId}/status`)
      .send({ status: 'ACCEPTED' });
    expect(accepted.status).toBe(200);

    const team = await ben.agent.get(`/api/challenges/${id}/team`);
    expect(team.status).toBe(200);
    expect(team.body.data.team.members).toHaveLength(2);
  });

  test('a full team accepts nobody else', async () => {
    const { owner, ben, id } = await setUp(2);
    const chitra = await signUp('Chitra Iyer', 'chitra@example.com');

    const a1 = await ben.agent.post(`/api/challenges/${id}/applications`).send({});
    const a2 = await chitra.agent.post(`/api/challenges/${id}/applications`).send({});
    await owner.agent
      .patch(`/api/applications/${a1.body.data.application._id}/status`)
      .send({ status: 'ACCEPTED' });
    const second = await owner.agent
      .patch(`/api/applications/${a2.body.data.application._id}/status`)
      .send({ status: 'ACCEPTED' });

    expect(second.status).toBe(409);
    expect((await Team.findOne({ challengeId: id })).members).toHaveLength(2);
  });

  test('outsiders cannot see the team', async () => {
    const { ben, id } = await setUp();
    expect((await ben.agent.get(`/api/challenges/${id}/team`)).status).toBe(403);
  });
});

describe('13. Creating and assigning a task', () => {
  test('owner creates and assigns; assignee updates status only', async () => {
    const { owner, ben, id } = await setUp();
    const applied = await ben.agent.post(`/api/challenges/${id}/applications`).send({});
    await owner.agent
      .patch(`/api/applications/${applied.body.data.application._id}/status`)
      .send({ status: 'ACCEPTED' });
    const teamId = (await Team.findOne({ challengeId: id }))._id;

    const created = await owner.agent
      .post(`/api/teams/${teamId}/tasks`)
      .send({ title: 'Build the donor form', assignedTo: ben.user._id });
    expect(created.status).toBe(201);
    expect(created.body.data.task.assignedTo.name).toBe('Ben Das');
    const taskId = created.body.data.task._id;

    // Only the owner creates tasks.
    expect(
      (await ben.agent.post(`/api/teams/${teamId}/tasks`).send({ title: 'Something' })).status,
    ).toBe(403);

    // The assignee can move the task, but not rename it.
    expect(
      (await ben.agent.patch(`/api/tasks/${taskId}`).send({ status: 'IN_PROGRESS' })).status,
    ).toBe(200);
    expect((await ben.agent.patch(`/api/tasks/${taskId}`).send({ title: 'Renamed' })).status).toBe(
      403,
    );
    expect((await Task.findById(taskId)).status).toBe('IN_PROGRESS');

    const tasks = await ben.agent.get(`/api/teams/${teamId}/tasks`);
    expect(tasks.body.data.tasks).toHaveLength(1);
  });

  test('a task cannot be assigned to someone outside the team', async () => {
    const { owner, ben, id } = await setUp();
    const teamId = (await Team.findOne({ challengeId: id }))._id;
    const res = await owner.agent
      .post(`/api/teams/${teamId}/tasks`)
      .send({ title: 'Build the donor form', assignedTo: ben.user._id });
    expect(res.status).toBe(400);
  });
});
