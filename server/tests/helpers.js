// Small helpers shared by the test files.
const request = require('supertest');
const app = require('../src/app');
const { User, Skill } = require('../src/models');

// Registers a user and returns a logged-in agent (keeps the cookie) plus the user.
async function signUp(name, email) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Secret123',
    confirmPassword: 'Secret123',
  });
  const user = await User.findById(res.body.data.user._id);
  return { agent, user };
}

async function createSkill(name, category = 'PROGRAMMING') {
  return Skill.create({ name, category });
}

module.exports = { signUp, createSkill };
