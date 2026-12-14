// Loads every model in one place, so scripts and tests can register them all at once.
module.exports = {
  User: require('./User'),
  Skill: require('./Skill'),
  UserSkill: require('./UserSkill'),
  Exchange: require('./Exchange'),
  HelpRequest: require('./HelpRequest'),
  HelpOffer: require('./HelpOffer'),
  Challenge: require('./Challenge'),
  ChallengeApplication: require('./ChallengeApplication'),
  Team: require('./Team'),
  Task: require('./Task'),
  Wallet: require('./Wallet'),
  Transaction: require('./Transaction'),
  Post: require('./Post'),
  Comment: require('./Comment'),
  Notification: require('./Notification'),
  Report: require('./Report'),
};
