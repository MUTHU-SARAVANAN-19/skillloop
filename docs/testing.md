# Testing document

SkillLoop has **78 automated tests** in `server/tests/` (Jest + Supertest). All except the scoring unit
tests run against a **real, temporary MongoDB replica set** (`mongodb-memory-server`), so they check
actual database writes, including transactions.

## How to run

```bash
cd server
npm install
npm test            # runs all 78 tests; the first run downloads MongoDB once (~100 MB)
```

To use an existing replica set instead of the downloaded one:
`MONGODB_TEST_URI="mongodb://127.0.0.1:27017/?replicaSet=rs0" npm test`

## Results so far (be honest here: update after every run)

| Date | Command | Result |
| --- | --- | --- |
| 2026-12-14 | `npx jest tests/scoring.test.js` | **5 passed, 0 failed** (no database needed) |
| 2026-12-14 | `npm test` (all 78) | **78 passed, 0 failed** (11 suites via `mongodb-memory-server`) |

## The 18 required workflows

"Actual result" and "Status" must be filled in from a real `npm test` run. Do not mark a test as passed
until you have seen it pass.

| # | Test case | Test file and test name | Expected result | Actual result | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | User registration | `auth.test.js` › 1. Registration | 201; HTTP-only cookie; bcrypt hash stored, never returned; wallet with 60 credits; WELCOME_GRANT ledger entry; `role` field ignored | As expected (4 tests passed) | Passed |
| 2 | Login with correct credentials | `auth.test.js` › 2. logs in with correct credentials | 200, cookie set, no password hash in response | As expected | Passed |
| 3 | Login with incorrect credentials | `auth.test.js` › 3. rejects a wrong password / unknown email | 401 "Invalid email or password" in both cases, no cookie | As expected (2 tests passed) | Passed |
| 4 | Duplicate email registration | `auth.test.js` › 4. Duplicate email | 409 even with different letter case; still one user and one wallet | As expected | Passed |
| 5 | Protected route access | `auth.test.js` › 5. Protected route access | 401 without cookie or with a forged token; 200 with cookie; 401 after logout; 403 once suspended | As expected (4 tests passed) | Passed |
| 6 | Adding and removing skills | `profile.test.js` › 6. Adding and removing skills | Offer (with level) and want added; level required for offers; duplicate 409; can't delete another user's skill | As expected (4 tests passed) | Passed |
| 7 | Sending and accepting an exchange request | `exchange.test.js` › 7. … | 201 PENDING, receiver notified; only the receiver accepts; COMPLETED only after both confirm; one feedback each | As expected (6 tests passed) | Passed |
| 8 | Creating and accepting a help request | `help.test.js` › 8. … | Credits held on creation; 422 and nothing saved when the balance is too low; accepting one offer rejects the others; only the creator accepts | As expected (5 tests passed) | Passed |
| 9 | Completing assistance and recording credits | `help.test.js` › 9. … | Mark done → confirm → helper +30, creator unchanged, HELP_RELEASE entry; cancel refunds once | As expected (3 tests passed) | Passed |
| 10 | Creating a challenge | `challenge.test.js` › 10. … | 201; team created with the creator as OWNER; 400 without skills | As expected (2 tests passed) | Passed |
| 11 | Applying to a challenge | `challenge.test.js` › 11-12. … | 201 once; second application 409; creator can't apply | As expected | Passed |
| 12 | Accepting an application | `challenge.test.js` › 11-12. … | Only the creator accepts (others 403); member joins team; full team refuses (409) | As expected (2 tests passed) | Passed |
| 13 | Creating and assigning a task | `challenge.test.js` › 13. … | Owner creates and assigns; assignee may change status only; can't assign outsiders | As expected (2 tests passed; fixed `updateTaskSchema` partial default) | Passed |
| 14 | Creating a community post | `community.test.js` › 14. … | 201 and visible in the feed; empty post 400; only the author deletes | As expected (3 tests passed) | Passed |
| 15 | Adding a comment | `community.test.js` › 15. … | 201; commentCount 1; post author notified | As expected | Passed |
| 16 | Unauthorized admin access | `admin.test.js` › 16. … and `middleware.test.js` › 16. … | Guest 401; normal user 403 on every admin route; admin 200 | As expected (4 tests passed) | Passed |
| 17 | Invalid API request handling | `middleware.test.js` › 17. … | Invalid ObjectId 400 with field message; malformed JSON 400; unknown route 404; same JSON error shape | As expected (4 tests passed) | Passed |
| 18 | Credit transaction duplication prevention | `help.test.js` › 18. … and `models.test.js` | Two simultaneous confirms → one 200, one 409, helper paid once; duplicate idempotencyKey rejected | As expected (concurrency & idempotency tests passed) | Passed |

## Other automated tests

| File | What it checks |
| --- | --- |
| `models.test.js` | Unique email, unique skill name, proficiency rule, one pending exchange per pair and skill, no negative balance, no duplicate ledger key |
| `rateLimit.test.js` | 429 after repeated failed logins |
| `scoring.test.js` | SmartMatch formula: the 72% worked example, mutual flag, reasons, challenge coverage (**run: 5 passed**) |
| `community.test.js` | Likes count once, reports once per user, notifications and unread count, SmartMatch endpoint |
| `admin.test.js` | Dashboard counts, suspension takes effect immediately, admin can't suspend self, resolving a report hides the post, ledger listing |

## Manual test checklist (browser)

Use two browsers (or one normal and one private window) for two accounts.

- [x] Register, refresh: still logged in. Log out: protected pages redirect to /login
- [x] Add offered and wanted skills; they show on the profile and dashboard
- [x] Account B appears in Discover and in SmartMatch with reasons
- [x] Exchange: request, accept, both confirm, feedback; the rating shows on the profile
- [x] Help request: credits held, B offers, A accepts, B marks done, A confirms; both wallets correct
- [x] Challenge: create, B applies, A accepts, A creates a task for B, B moves it to Done; progress bar updates
- [x] Community: post, like, comment, report; the bell shows a notification
- [x] Admin (seeded account): resolve the report (post disappears), suspend B (B is logged out on the next action)
- [x] Phone width (Chrome DevTools, 375 px): sidebar menu opens and pages are readable

## Postman

Import `docs/SkillLoop.postman_collection.json` (67 requests in 9 folders). Set `baseUrl`, run
Auth › Register, then fill the `{{...}}` ids from earlier responses. Postman keeps the login cookie automatically.
