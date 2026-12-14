# Phase 4a: Profiles, skills and Skill Exchange

## New API

| Method | Path | Who | What it does |
| --- | --- | --- | --- |
| GET | `/api/users` | Logged in | Search members: `q`, `skill`, `category`, `type=OFFER\|WANT`, `page`, `limit` |
| GET | `/api/users/me` | Logged in | My profile, skills (offers/wants) and rating |
| PUT | `/api/users/me` | Logged in | Update name, bio, location, interests, availability, image URL |
| PUT | `/api/users/me/password` | Logged in | Change password (needs the current one) |
| GET | `/api/users/:id` | Logged in | A member's public profile (no email) |
| GET | `/api/skills` | Logged in | Skill catalogue: `q`, `category` |
| POST | `/api/skills` | Logged in | Add a missing skill (returns the existing one if the name matches) |
| GET | `/api/user-skills/me` | Logged in | My skills |
| POST | `/api/user-skills` | Logged in | Add a skill I offer (with level) or want |
| DELETE | `/api/user-skills/:id` | Owner | Remove one of my skills |
| POST | `/api/exchanges` | Logged in | Send a request |
| GET | `/api/exchanges` | Logged in | `box=received\|sent\|all`, `status` |
| GET | `/api/exchanges/:id` | Either person | One exchange |
| PATCH | `/api/exchanges/:id/status` | Receiver: ACCEPTED/REJECTED; requester: CANCELLED | Respond to a pending request |
| POST | `/api/exchanges/:id/complete` | Either person | Confirm my side; COMPLETED when both confirm |
| POST | `/api/exchanges/:id/feedback` | Either person, once | Rating 1-5 and a comment |

## Exchange rules in plain words

1. You can only request a skill the other person **offers**. If you offer something in return, it must be on **your** profile.
2. Only one **pending** request per person and skill.
3. Only the receiver can accept or reject; only the sender can cancel.
4. Status changes use a condition (`status: 'PENDING'`), so two quick clicks can't both succeed.
5. An exchange is **completed only when both people confirm**. Then each can leave one rating.
6. No credits move in exchanges. Ratings show on profiles as an average.

## New pages

| Route | Page |
| --- | --- |
| `/profile` | My profile |
| `/profile/edit` | Edit details, availability, and manage skills |
| `/discover` | Search members by name, skill and category |
| `/users/:id` | Member profile + "Request a skill exchange" form (pre-selects a mutual skill) |
| `/exchanges` | Received / Sent / All, with Accept, Reject, Cancel, Mark completed, Feedback |
| `/settings` | Change password |

`src/hooks/useApi.js` loads data for a page and returns `{ data, loading, error, reload }`.
All API calls live in `src/api/index.js`.

## Tests

- `tests/profile.test.js`: workflow 6 (add/remove skills), profile updates ignore `role`/`email`, public profile hides email, password change, member search.
- `tests/exchange.test.js`: workflow 7 (send, accept, both confirm, feedback), permissions, duplicates, stranger access.
