// Adds the starting skill catalogue. Safe to run many times: existing skills are skipped.
// Usage: npm run seed:skills
const mongoose = require('mongoose');
const env = require('../src/config/environment');
const connectDB = require('../src/config/db');
const Skill = require('../src/models/Skill');
const skills = require('../src/seed/skills.data');

async function seedSkills() {
  await connectDB(env.MONGODB_URI);

  let added = 0;
  for (const skill of skills) {
    const normalizedName = skill.name.trim().toLowerCase();
    const result = await Skill.updateOne(
      { normalizedName },
      { $setOnInsert: { ...skill, normalizedName } }, // only sets fields when inserting
      { upsert: true },
    );
    added += result.upsertedCount;
  }

  console.log(`Skills added: ${added}, already present: ${skills.length - added}`);
  await mongoose.disconnect();
}

seedSkills().catch((error) => {
  console.error(error);
  process.exit(1);
});
