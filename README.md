# SkillLoop

**Share Skills. Exchange Help. Build Together.**

SkillLoop is a MERN stack community platform where people trade skills, help each other for
time-based community credits, and form teams to solve real-world problems.

> **Live demo:** _not deployed yet: add the Vercel URL here after following `docs/deployment.md`_
> **Repository:** _add your GitHub URL here, e.g. https://github.com/your-username/skillloop_

---

## 1. Problem statement

People have skills that others nearby need, but finding each other is hard. Students can't always pay
for courses or mentors. People who need small, practical help don't know whom to ask. People with
project ideas struggle to find collaborators with complementary skills. These opportunities are
scattered across social media, chat groups and separate service apps, and none of them records who
helped whom.

## 2. Proposed solution

One platform with four connected loops and two supporting features:

| Module | What it does |
| --- | --- |
| **Skill Exchange** | Two people teach each other. No credits involved. |
| **HelpLoop** | Ask for help, or give it, paid in community credits (1 credit = 1 minute). |
| **ChallengeConnect** | Post a real problem, recruit a team, assign and track tasks. |
| **SmartMatch** | Rule-based recommendations of people and challenges, with the score explained. |
| **Community Credits** | A wallet and an auditable ledger; credits are held, released or refunded safely. |
| **Community Hub** | Posts, likes, comments, reports and in-app notifications. |

## 3. Features

- **Accounts:** register, log in, log out, edit profile, change password; JWT in an HTTP-only cookie.
- **Skills:** a categorised catalogue; list skills you offer (with level) and want; search members by skill.
- **Skill exchange:** request, accept or reject, cancel, two-sided completion, one rating each.
- **HelpLoop:** post a request (credits held), receive offers, accept one, helper marks done,
  requester confirms (credits released), or cancel (credits refunded).
- **Challenges:** create (a team is created with you as owner), apply, accept or decline, a full-team limit,
  a task board with To do, In progress and Done, and a progress bar.
- **SmartMatch:** `Match = 60% skills + 25% shared interests + 15% overlapping availability`, with plain reasons
  such as "Can teach you UI/UX Design (Expert)". No AI is claimed or used.
- **Wallet:** balance, credits held, and a filterable ledger. 60 welcome credits. No cash value.
- **Community:** general, question and learning posts; likes; comments; reports; a notification bell.
- **Admin:** platform stats, user search, suspend or reactivate, report moderation, full transaction ledger.
- **Quality:** validation on client and server, one JSON error format, rate-limited login,
  responsive layout, loading, empty and error states everywhere.

## 4. Technologies

| Layer | Tools |
| --- | --- |
| Frontend | React 19, Vite, React Router, Tailwind CSS 4, Axios, Context API, Lucide icons |
| Backend | Node.js 20+, Express 5, Mongoose 9, zod, JWT, bcryptjs, helmet, cors, express-rate-limit |
| Database | MongoDB (Atlas in production; a replica set is needed for transactions) |
| Testing | Jest, Supertest, mongodb-memory-server, Postman |
| Tooling | Git and GitHub, ESLint, Prettier, Code0 VS Code extension |
| Deployment | Vercel (client), Render (API), MongoDB Atlas (database) |

## 5. Architecture

```mermaid
flowchart TD
    B[Browser: React app] -->|/api/* with HTTP-only cookie| V[Vercel rewrite, local: Vite proxy]
    V --> E[Express app.js: helmet, cors, json, cookies]
    E --> R[Module routes]
    R --> G[Guards: requireAuth, requireAdmin, validate with zod]
    G --> C[Controller: reads req, sends response]
    C --> S[Service: business rules, ownership, transactions]
    S --> M[Mongoose models]
    M --> D[(MongoDB Atlas)]
    S -.->|any error| X[errorMiddleware: success false, message, errors]
```

Every request follows the same path. **Business rules live only in services**, so controllers stay small
and every rule is in one place. Credit moves always run inside a MongoDB transaction.

## 6. Folder structure

```
skillloop/
├── client/                      React app (Vite)
│   ├── src/
│   │   ├── api/                 axios.js (one instance) + index.js (every API call)
│   │   ├── context/             AuthContext.jsx (logged-in user)
│   │   ├── routes/guards.jsx    ProtectedRoute, GuestRoute, AdminRoute
│   │   ├── layouts/             PublicLayout, AppLayout (sidebar, top bar, notification bell)
│   │   ├── components/          ui/ (Button, Input, Card, ...) + shared cards
│   │   ├── hooks/useApi.js      load data: { data, loading, error, reload }
│   │   ├── pages/               public, profile, discover, exchanges, help, challenges,
│   │   │                        community, admin, dashboard, wallet, settings ...
│   │   └── utils/               constants.js, validators.js
│   └── vercel.json              /api rewrite to Render + SPA fallback
├── server/                      Express API
│   ├── src/
│   │   ├── config/              environment.js, db.js
│   │   ├── constants/enums.js   every allowed status and category
│   │   ├── middleware/          auth, admin, validation, error
│   │   ├── models/              16 Mongoose models
│   │   ├── modules/             auth, users, skills, exchange, help, wallet, challenges,
│   │   │                        matching, community, notifications, admin
│   │   │                        (each: *.routes.js, *.controller.js, *.service.js, *.validation.js)
│   │   ├── utils/               ApiError, ApiResponse, asyncHandler, withTransaction, pagination
│   │   ├── app.js               builds the app (used by tests)
│   │   └── server.js            connects to the DB and starts listening
│   ├── scripts/                 seedSkills.js, seedAdmin.js
│   └── tests/                   78 Jest + Supertest tests
├── docs/                        phase guides, testing, deployment, Code0 log, Postman collection
├── screenshots/                 real screenshots of the running app
├── render.yaml                  Render blueprint for the API
└── .env.example
```

## 7. Database design

16 collections. `User` is the hub; `Skill` links people, exchanges and challenges.

```mermaid
erDiagram
    USER ||--|| WALLET : owns
    USER ||--o{ USER_SKILL : lists
    SKILL ||--o{ USER_SKILL : "listed as"
    USER ||--o{ EXCHANGE : "requests or receives"
    SKILL ||--o{ EXCHANGE : "offered or requested"
    USER ||--o{ HELP_REQUEST : "creates or helps"
    HELP_REQUEST ||--o{ HELP_OFFER : receives
    USER ||--o{ HELP_OFFER : makes
    HELP_REQUEST ||--o{ TRANSACTION : "holds, releases, refunds"
    USER ||--o{ TRANSACTION : "sends or receives"
    USER ||--o{ CHALLENGE : creates
    CHALLENGE }o--o{ SKILL : requires
    CHALLENGE ||--o{ CHALLENGE_APPLICATION : receives
    USER ||--o{ CHALLENGE_APPLICATION : submits
    CHALLENGE ||--|| TEAM : has
    TEAM }o--o{ USER : "members (embedded)"
    TEAM ||--o{ TASK : contains
    USER ||--o{ POST : writes
    POST ||--o{ COMMENT : has
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ REPORT : files
```

Important rules enforced by the database itself:

| Rule | How |
| --- | --- |
| One account per email | unique index on `User.email` (stored lowercase) |
| No duplicate skills | unique `Skill.normalizedName`; unique `{userId, skillId, type}` on `UserSkill` |
| One pending exchange per pair and skill | partial unique index where `status = PENDING` |
| One offer / application per person | unique `{helpRequestId, helperId}`, `{challengeId, userId}` |
| Balance never negative | `min: 0` + conditional `$inc` with `balance: { $gte: amount }` |
| Each credit operation recorded once | unique `Transaction.idempotencyKey` (e.g. `help:<id>:release`) |

## 8. Community credits: how they are kept safe

| Event | Wallet change | Ledger entry |
| --- | --- | --- |
| Sign up | +60 | `WELCOME_GRANT` |
| Post a help request | requester −minutes (refused if not enough) | `HELP_HOLD` |
| Requester confirms help | helper +minutes | `HELP_RELEASE` |
| Requester cancels (before "done") | requester +minutes back | `HELP_REFUND` |

1. Status change and wallet change are saved **together in one transaction**, or not at all.
2. Updates are **conditional on the current status**, so a double click can't pay twice (the second gets 409).
3. **No negative balances:** the debit only matches when the balance is large enough.
4. **Unique idempotency keys** reject any repeated ledger entry.
5. **No endpoint changes a balance.** The wallet API is read-only, even for admins.

## 9. API overview

All responses: `{ success, message, data }` or `{ success: false, message, errors: [{ field, message }] }`.
Lists accept `?page=&limit=` (max 50).

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` · `GET /api/health` |
| Users | `GET /api/users` (search) · `GET/PUT /api/users/me` · `PUT /api/users/me/password` · `GET /api/users/:id` |
| Skills | `GET/POST /api/skills` · `GET /api/user-skills/me` · `POST /api/user-skills` · `DELETE /api/user-skills/:id` |
| Exchanges | `POST/GET /api/exchanges` · `GET /api/exchanges/:id` · `PATCH /:id/status` · `POST /:id/complete` · `POST /:id/feedback` |
| HelpLoop | `POST/GET /api/help-requests` · `GET /:id` · `POST /:id/offers` · `PATCH /api/help-offers/:id/status` · `POST /:id/mark-done` · `POST /:id/complete` · `POST /:id/cancel` |
| Wallet | `GET /api/wallet` · `GET /api/wallet/transactions` |
| Challenges | `POST/GET /api/challenges` · `GET/PATCH /:id` · `POST/GET /:id/applications` · `PATCH /api/applications/:id/status` · `GET /:id/team` |
| Tasks | `GET /api/teams/me` · `POST/GET /api/teams/:id/tasks` · `PATCH/DELETE /api/tasks/:id` |
| SmartMatch | `GET /api/matches/people` · `GET /api/matches/challenges` |
| Community | `POST/GET /api/posts` · `GET/DELETE /api/posts/:id` · `POST /:id/comments` · `DELETE /api/comments/:id` · `POST/DELETE /:id/likes` · `POST /api/reports` |
| Notifications | `GET /api/notifications` · `PATCH /:id/read` · `PATCH /read-all` |
| Admin | `GET /api/admin/dashboard` · `GET /users` · `PATCH /users/:id/status` · `GET /transactions` · `GET /reports` · `PATCH /reports/:id` |

The full collection with example bodies is in `docs/SkillLoop.postman_collection.json` (67 requests).

## 10. Installation

Requirements: **Node.js 20+**, a **MongoDB Atlas** cluster (free tier) or a local MongoDB **replica set**.

```bash
git clone <your-repo-url> skillloop
cd skillloop

cd server && npm install && cd ..
cd client && npm install && cd ..
```

## 11. Environment variables

Copy `server/.env.example` to `server/.env`:

| Variable | Example | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb+srv://user:pass@cluster/skillloop` | Database (must be a replica set) |
| `JWT_SECRET` | 48+ random characters | Signs login tokens (min 32) |
| `JWT_EXPIRES_DAYS` | `7` | Login lifetime |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed browser origin(s), comma-separated |
| `COOKIE_SAMESITE` | `lax` | Keep `lax` with the proxy/rewrite setup |
| `BCRYPT_ROUNDS` | `12` | Password hashing cost |
| `AUTH_RATE_LIMIT_MAX` | `10` | Failed logins per IP per 15 min |
| `WELCOME_GRANT_CREDITS` | `60` | Credits for new users |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | | Used only by `npm run seed:admin` |

The client needs no variables locally (`client/.env.example` explains the optional `VITE_API_URL`).

## 12. Run the backend

```bash
cd server
npm run seed:skills    # 40 starter skills (safe to repeat)
npm run seed:admin     # first admin account from .env
npm run dev            # http://localhost:5000/api/health
```

## 13. Run the frontend

```bash
cd client
npm run dev            # http://localhost:5173 (Vite forwards /api to port 5000)
```

## 14. Screenshots

![Dashboard](screenshots/dashboard.png)
![SmartMatch](screenshots/smartmatch.png)
![Help request](screenshots/help-request.png)
![Team board](screenshots/team-board.png)
![Wallet](screenshots/wallet.png)
![Admin](screenshots/admin.png)

## 15. Testing

```bash
cd server
npm test
```

78 automated tests cover all 18 required workflows against a real temporary MongoDB. See
**`docs/testing.md`** for the test-case table (expected and actual results) and a manual browser checklist.

**Current status:** all **78 automated tests across 11 suites** have been run and pass (`78 passed, 0 failed`), and the results are recorded in `docs/testing.md`.

## 16. Code0 AI development experience

The Code0 VS Code extension was used during development for understanding the architecture,
building components and APIs, debugging and reviewing tests. **The verified activities are recorded
in `docs/code0-log.md`**, each with what Code0 suggested and what was checked independently.

_Summarise 3–5 of those activities here once they are logged._

## 17. Known limitations

- Credits for a help request are fixed at the estimated minutes; there is no dispute process if the two people disagree.
- Two accounts controlled by one person could pass credits between them. Credits are only moved, never created after the welcome grant, and the admin ledger makes this visible.
- Notifications are checked once a minute (polling), not pushed in real time.
- Profile and post images are URLs only (no upload).
- No email verification or password reset by email.
- The cancel and refund option ends once the helper marks the work as done, to protect helpers.
- SmartMatch considers at most 200 candidates per request; enough for a community, not for millions of users.
- Render's free tier sleeps when idle, so the first request after a pause can be slow.

## 18. Future enhancements

- Real-time chat and notifications with Socket.IO
- Image uploads with Cloudinary
- Email verification and password reset
- Dispute handling and partial credit for help requests
- Ratings and reviews for HelpLoop helpers
- Calendar scheduling for exchange sessions
- Frontend tests with React Testing Library and a CI pipeline (GitHub Actions)

## 19. Deployment

Step-by-step instructions are in **`docs/deployment.md`**: MongoDB Atlas, then Render (`render.yaml`),
then Vercel (`client/vercel.json`). The Vercel rewrite keeps the login cookie first-party.

## 20. Learn the codebase

| Document | Covers |
| --- | --- |
| `docs/phase-2-backend-foundation.md` | Request flow, every server file, auth decisions |
| `docs/phase-3-frontend-foundation.md` | Client structure, login flow |
| `docs/phase-4a-profiles-and-exchange.md` | Profiles, skills, exchange rules |
| `docs/phase-4b-helploop-and-credits.md` | Credit flow and safeguards |
| `docs/phase-4c-challenges.md` | Challenges, teams, tasks, permissions |
| `docs/phase-4d-smartmatch-and-community.md` | Matching formula, community, notifications |
| `docs/testing.md` · `docs/deployment.md` · `docs/code0-log.md` | Testing, deployment, AI tool log |
