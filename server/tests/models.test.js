// Checks the database rules defined in the models: required fields,
// allowed values and unique indexes. These protect data even if a service has a bug.
const mongoose = require('mongoose');
const { User, Skill, UserSkill, Exchange, Wallet, Transaction } = require('../src/models');
const testDb = require('./testDb');

const newId = () => new mongoose.Types.ObjectId();

beforeAll(testDb.connect);
afterEach(testDb.clear);
afterAll(testDb.close);

test('user email is unique', async () => {
  await User.create({ name: 'Asha', email: 'asha@example.com', passwordHash: 'x' });
  await expect(
    User.create({ name: 'Other', email: 'ASHA@example.com', passwordHash: 'y' }),
  ).rejects.toMatchObject({ code: 11000 });
});

test('skill names are unique regardless of case and spacing', async () => {
  await Skill.create({ name: 'UI/UX Design', category: 'DESIGN' });
  await expect(
    Skill.create({ name: '  ui/ux   design ', category: 'DESIGN' }),
  ).rejects.toMatchObject({ code: 11000 });
});

test('an offered skill needs a proficiency level, a wanted skill does not', async () => {
  const userId = newId();
  const skillId = newId();

  await expect(UserSkill.create({ userId, skillId, type: 'OFFER' })).rejects.toThrow(
    /proficiencyLevel/,
  );
  await expect(UserSkill.create({ userId, skillId, type: 'WANT' })).resolves.toBeDefined();
});

test('only one PENDING exchange per pair and skill, but a new one after it finishes', async () => {
  const pair = { requesterId: newId(), receiverId: newId(), requestedSkill: newId() };

  const first = await Exchange.create(pair);
  await expect(Exchange.create(pair)).rejects.toMatchObject({ code: 11000 });

  first.status = 'COMPLETED';
  await first.save();
  await expect(Exchange.create(pair)).resolves.toBeDefined();
});

test('a wallet balance cannot be negative', async () => {
  await expect(Wallet.create({ userId: newId(), balance: -5 })).rejects.toThrow(
    /Balance cannot be negative/,
  );
});

test('the same credit operation cannot be recorded twice', async () => {
  const entry = {
    receiverId: newId(),
    amount: 30,
    type: 'HELP_RELEASE',
    idempotencyKey: 'help:abc:release',
  };

  await Transaction.create(entry);
  await expect(Transaction.create(entry)).rejects.toMatchObject({ code: 11000 });
  expect(await Transaction.countDocuments()).toBe(1);
});
