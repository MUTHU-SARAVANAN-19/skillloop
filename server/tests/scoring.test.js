// SmartMatch scoring rules. Pure functions: no database needed.
const { scorePerson, scoreChallenge, overlapScore } = require('../src/modules/matching/scoring');

// The worked example from the Phase 1 design document.
const asha = {
  user: {
    interests: ['web', 'design', 'startups'],
    availability: ['WEEKDAY_EVENING', 'WEEKEND_EVENING'],
  },
  skills: {
    offers: [{ skillId: 'java', name: 'Java', proficiencyLevel: 'ADVANCED' }],
    wants: [{ skillId: 'uiux', name: 'UI/UX' }],
  },
};
const ben = {
  user: { interests: ['design', 'music'], availability: ['WEEKDAY_EVENING'] },
  skills: {
    offers: [{ skillId: 'uiux', name: 'UI/UX', proficiencyLevel: 'EXPERT' }],
    wants: [{ skillId: 'java', name: 'Java' }],
  },
};

test('reproduces the worked example: 72%, mutual', () => {
  const result = scorePerson(asha, ben);

  expect(result.breakdown).toEqual({ skill: 97, interest: 25, availability: 50 });
  expect(result.score).toBe(72); // 0.6×97 + 0.25×25 + 0.15×50 = 71.95
  expect(result.mutual).toBe(true);
  expect(result.reasons).toEqual([
    'Can teach you UI/UX (Expert)',
    'Wants to learn Java, which you offer',
    'Shared interests: design',
    'Both free: weekday evening',
  ]);
});

test('no shared skills means a skill score of 0', () => {
  const stranger = {
    user: { interests: [], availability: [] },
    skills: {
      offers: [{ skillId: 'cooking', name: 'Cooking', proficiencyLevel: 'EXPERT' }],
      wants: [],
    },
  };
  expect(scorePerson(asha, stranger).breakdown.skill).toBe(0);
});

test('a one-way match (they teach me, want nothing back) is not mutual', () => {
  const teacher = {
    user: { interests: [], availability: [] },
    skills: {
      offers: [{ skillId: 'uiux', name: 'UI/UX', proficiencyLevel: 'BEGINNER' }],
      wants: [],
    },
  };
  const result = scorePerson(asha, teacher);
  expect(result.mutual).toBe(false);
  expect(result.breakdown.skill).toBe(28); // 100 × 0.7 × 0.4
  expect(result.breakdown.availability).toBe(50); // unknown = neutral
});

test('overlapScore is shared items divided by all distinct items', () => {
  expect(overlapScore(['a', 'b'], ['b', 'c'])).toBeCloseTo(33.33, 1);
  expect(overlapScore([], [])).toBe(0);
});

test('challenge score is the level-weighted share of required skills I offer', () => {
  const required = [
    { _id: 'react', name: 'React' },
    { _id: 'node', name: 'Node.js' },
  ];
  const myOffers = [{ skillId: 'react', name: 'React', proficiencyLevel: 'EXPERT' }];

  const result = scoreChallenge(myOffers, required);
  expect(result.score).toBe(50);
  expect(result.matchedSkills).toEqual(['React']);
  expect(result.missingSkills).toEqual(['Node.js']);
});
