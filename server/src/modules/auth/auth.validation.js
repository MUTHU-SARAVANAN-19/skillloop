// Rules for the data the auth endpoints accept.
// Fields not listed here (for example "role") are removed automatically.
const { z } = require('zod');

// Password strength rule, also used when changing a password.
const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Z]/, 'Password needs at least one uppercase letter')
  .regex(/[a-z]/, 'Password needs at least one lowercase letter')
  .regex(/[0-9]/, 'Password needs at least one number');

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
    email: z.string().trim().toLowerCase().email('Enter a valid email address'),
    password: passwordRule,
    confirmPassword: z.string(),
    bio: z.string().trim().max(300).default(''),
    location: z.string().trim().max(80).default(''),
    interests: z.array(z.string().trim().toLowerCase().min(1).max(30)).max(10).default([]),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

module.exports = { registerSchema, loginSchema, passwordRule };
