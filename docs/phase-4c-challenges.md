# Phase 4c: ChallengeConnect (challenges, teams, tasks)

## Flow

1. A user posts a challenge (title, problem, required skills, expected outcomes, category, max team size).
   A **team is created at the same time**, with the creator as `OWNER` (one transaction).
2. Others apply once each with a message. The creator can't apply; members can't apply again.
3. The creator accepts or declines. Accepting adds the person to the team as `MEMBER`, only if the
   team still has room (checked inside the database update, so two quick accepts can't overfill it).
4. On the team dashboard the owner creates tasks and assigns them to members.
   The assignee can move their task between To do, In progress and Done. Progress = done / total.

## Who can do what

| Action | Who |
| --- | --- |
| Apply / withdraw an application | Anyone except the creator and current members |
| Accept / decline applications, change challenge status | Creator only |
| See team and tasks | Team members (and admins) |
| Create, edit, assign, delete tasks | Team owner |
| Change a task's status | Team owner or the assignee |

## API

`POST/GET /api/challenges`, `GET/PATCH /api/challenges/:id`, `POST/GET /api/challenges/:id/applications`,
`PATCH /api/applications/:id/status`, `GET /api/challenges/:id/team`, `GET /api/teams/me`,
`POST/GET /api/teams/:id/tasks`, `PATCH/DELETE /api/tasks/:id`.

## Pages

`/challenges` (Open, Created by me, Teams I joined), `/challenges/new`, `/challenges/:id`
(details, team, apply or review applications), `/challenges/:id/team` (members, progress, task board).
The dashboard shows "Active projects".

## Tests (`tests/challenge.test.js`)

10 create (team with owner, skills required) · 11 apply (once, not the creator) · 12 accept (only the creator,
team grows, full team refuses) · 13 tasks (owner creates and assigns, assignee changes status only,
no assigning outsiders).
