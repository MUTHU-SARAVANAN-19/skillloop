// Same lists as server/src/constants/enums.js, with friendly labels.

export const SKILL_CATEGORIES = [
  'PROGRAMMING',
  'DESIGN',
  'DATA',
  'LANGUAGES',
  'MUSIC_ARTS',
  'ACADEMICS',
  'BUSINESS',
  'LIFE_SKILLS',
  'OTHER',
];

export const POST_TYPES = ['GENERAL', 'QUESTION', 'LEARNING'];

export const PROFICIENCY_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'];

export const AVAILABILITY_SLOTS = [
  'WEEKDAY_MORNING',
  'WEEKDAY_AFTERNOON',
  'WEEKDAY_EVENING',
  'WEEKEND_MORNING',
  'WEEKEND_AFTERNOON',
  'WEEKEND_EVENING',
];

// 'MUSIC_ARTS' -> 'Music arts', 'WEEKDAY_EVENING' -> 'Weekday evening'
export function label(value = '') {
  const text = value.replaceAll('_', ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
