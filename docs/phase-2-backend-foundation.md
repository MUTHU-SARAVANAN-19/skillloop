# Phase 2: Backend foundation and authentication

This phase builds the server's skeleton, all 16 database models, and a complete
login system. Every later feature plugs into this structure.

## How a request travels through the server

```
Request
  -> app.js          security headers, CORS, JSON parsing, cookies
  -> *.routes.js     picks the right handler for the URL
  -> middleware      requireAuth (logged in?), requireAdmin (admin?), validate (data OK?)
  -> *.controller.js reads the request, calls the service, sends the response
  -> *.service.js    the actual rules ("is the email taken?", "create user + wallet")
  -> models/*.js     reads and writes MongoDB
Any error at any step -> errorMiddleware.js -> { success: false, message, errors }
```

## What each file does

| File | Purpose |
| --- | --- |
| `src/server.js` | Entry point. Connects to MongoDB, then starts listening. |
| `src/app.js` | Builds the Express app and registers middleware and routes. Kept separate from `server.js` so tests can use the app without starting a server. |
| `src/config/environment.js` | Reads `.env` once. Stops the app with a clear message if `MONGODB_URI` or `JWT_SECRET` is missing. |
| `src/config/db.js` | Connects Mongoose to MongoDB. |
| `src/constants/enums.js` | Every fixed list (statuses, categories, levels) in one place. |
| `src/models/*.js` | The 16 collections: fields, rules and indexes. `models/index.js` loads them all. |
| `src/middleware/authMiddleware.js` | Reads the JWT cookie, checks it, loads the user, blocks suspended accounts. |
| `src/middleware/adminMiddleware.js` | Returns 403 unless the user is an admin. |
| `src/middleware/validationMiddleware.js` | Checks request data with zod. Unknown fields such as `role` are removed. |
| `src/middleware/errorMiddleware.js` | Turns every error into the same JSON shape with the right status code. |
| `src/utils/ApiError.js` | `throw new ApiError(404, 'Not found')`: an error with a status code. |
| `src/utils/ApiResponse.js` | `sendSuccess(res, 200, 'Done', data)`: the success shape. |
| `src/utils/asyncHandler.js` | Passes errors from async controllers to the error middleware. |
| `src/utils/withTransaction.js` | Runs several writes as one unit (all or nothing). |
| `src/modules/auth/*` | Register, login, logout, current user (routes, validation, controller, service). |
| `src/modules/wallet/wallet.service.js` | The only code that changes balances. For now: create a wallet with 60 welcome credits. |
| `scripts/seedSkills.js` | Adds 40 starter skills. Safe to run repeatedly. |
| `scripts/seedAdmin.js` | Creates the first admin from `.env` (registration can never create one). |
| `tests/*` | Jest + Supertest tests against a real temporary MongoDB. |

## Key decisions, in plain words

- **Login token in an HTTP-only cookie.** Browser JavaScript can't read it, so a
  malicious script can't steal it. The token stores only the user's id; the
  role and status are read from the database on every request, so suspending a
  user works immediately.
- **Registration is a transaction.** The user, their wallet and the welcome-grant
  ledger entry are saved together. If any step fails, nothing is saved.
- **Role can't be set from outside.** The validation schema removes unknown fields,
  and the service copies only named fields into the new user.
- **Same message for wrong email and wrong password**, so nobody can check which
  emails are registered.
- **Rate limit on login and register:** 10 failed attempts per IP per 15 minutes.
- **`bcryptjs`** is the pure-JavaScript version of bcrypt: same algorithm, but no
  native build step, so it installs the same way on Windows, macOS and Render.
- **CommonJS (`require`)** instead of ES modules, because Jest supports it without
  extra configuration.

## API added in this phase

| Method | Path | Access | Result |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | 200 if the database is connected, else 503 |
| POST | `/api/auth/register` | Public | 201, sets cookie, returns the user |
| POST | `/api/auth/login` | Public | 200, sets cookie, returns the user |
| POST | `/api/auth/logout` | Public | 200, clears cookie (works even if already logged out) |
| GET | `/api/auth/me` | Logged in | 200 with the current user |

## Running it

```bash
cd server
cp .env.example .env        # then fill in MONGODB_URI and JWT_SECRET
npm install
npm run seed:skills
npm run seed:admin
npm run dev                 # http://localhost:5000/api/health
npm test                    # downloads MongoDB once (~100 MB), then runs all tests
```

## Tests in this phase

| File | Covers |
| --- | --- |
| `tests/auth.test.js` | Workflows 1-5: registration, login, wrong password, duplicate email, protected route, logout, suspension |
| `tests/middleware.test.js` | Workflows 16-17: admin-only access, invalid id, malformed JSON, unknown route, health check |
| `tests/models.test.js` | Database rules: unique email, unique skill, proficiency rule, one pending exchange, no negative balance, no duplicate credit operation |
| `tests/rateLimit.test.js` | 429 after repeated failed logins |
