// Same rules as the server (server/src/modules/auth/auth.validation.js).
// Checking in the browser gives instant feedback; the server still checks again.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin({ email, password }) {
  const errors = {};
  if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateRegister(values) {
  const errors = {};
  if (values.name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address';

  const { password } = values;
  if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (!/[A-Z]/.test(password))
    errors.password = 'Password needs at least one uppercase letter';
  else if (!/[a-z]/.test(password))
    errors.password = 'Password needs at least one lowercase letter';
  else if (!/[0-9]/.test(password)) errors.password = 'Password needs at least one number';

  if (values.confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
  if (values.bio.length > 300) errors.bio = 'Bio must be at most 300 characters';
  return errors;
}

// "Web, Design , ,AI" -> ['web', 'design', 'ai']
export function parseInterests(text) {
  const items = text
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(items)].slice(0, 10);
}
