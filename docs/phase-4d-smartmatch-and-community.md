# Phase 4d: SmartMatch, Community Hub and notifications

## SmartMatch (rule-based, no AI)

```
Match = 0.60 × Skill + 0.25 × Interest + 0.15 × Availability      (each 0-100)

Skill        = 100 × (0.7 × forward + 0.3 × backward)
  forward    = sum of THEIR level weights for skills I want that they offer ÷ number of skills I want
  backward   = sum of MY level weights for skills they want that I offer ÷ number of skills they want
  level weights: Beginner 0.4, Intermediate 0.7, Advanced 0.9, Expert 1.0
Interest     = shared interests ÷ all distinct interests × 100
Availability = shared time slots ÷ all distinct slots × 100 (50 if either person left it empty)
```

- **Step 1, MongoDB:** find people who offer a skill I want or want a skill I offer (indexed `UserSkill` query, max 200).
- **Step 2, JavaScript:** `scoring.js` scores each one, keeps those with a skill score above 0, sorts, returns the top 20
  with plain-language reasons ("Can teach you UI/UX Design (Expert)").
- **Challenges:** coverage = level-weighted share of the required skills I offer; challenges I created, joined
  or applied to are skipped.
- `tests/scoring.test.js` reproduces the 72% worked example from the design doc. These 5 unit tests need no
  database and **have been run: 5 passed.**

## Community Hub

- Posts (General, Question, Learning), likes (`$addToSet` / `$pull`, so a like counts once), comments
  (the post keeps a `commentCount`), delete your own post or comment (soft delete: `isRemoved: true`).
- Report a post, comment or user once; reports go to the admin queue (next phase).

## Notifications

Created by the services when something happens to you: exchange requests and updates, help offers,
accepted offers, "help done", credits earned, cancellations, applications, task assignments, comments and likes.
The bell in the top bar shows the unread count, checked on every page change and once a minute (no Socket.IO).

## API

`GET /api/matches/people`, `GET /api/matches/challenges`,
`POST/GET /api/posts`, `GET/DELETE /api/posts/:id`, `POST /api/posts/:id/comments`, `DELETE /api/comments/:id`,
`POST/DELETE /api/posts/:id/likes`, `POST /api/reports`,
`GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`.

## Pages

`/recommendations` (People and Challenges, with score bars and reasons), `/community`, `/notifications`.
The dashboard now has recommended people and challenges and recent notifications.

## Tests

`tests/scoring.test.js` (run, passing) and `tests/community.test.js`: workflows 14 (post) and 15 (comment),
likes, reports, notifications, and the matching endpoint end to end.
