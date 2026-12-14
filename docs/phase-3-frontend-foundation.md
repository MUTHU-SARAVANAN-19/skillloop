# Phase 3: Frontend foundation

React (Vite) + Tailwind CSS + React Router + Axios. This phase adds the public
pages, login and registration connected to the API, and a first dashboard with
real data.

## How the client talks to the server

- `src/api/axios.js` creates one Axios instance with `baseURL: '/api'` and
  `withCredentials: true` (send the login cookie).
- In development, Vite forwards `/api` to `http://localhost:5000`
  (`vite.config.js`). The browser sees one origin, so the HTTP-only cookie just works.
  In production, a Vercel rewrite does the same job (Phase 7).

## What each file does

| File | Purpose |
| --- | --- |
| `src/main.jsx` | Starts React and loads the CSS. |
| `src/App.jsx` | The list of all routes and who may see each one. |
| `src/context/AuthContext.jsx` | Holds the logged-in user. On load it calls `/auth/me`; exposes `login`, `register`, `logout`. |
| `src/routes/guards.jsx` | `ProtectedRoute` (logged in only), `GuestRoute` (login/register only for guests), `AdminRoute`. |
| `src/layouts/PublicLayout.jsx` | Navbar and footer for public pages. |
| `src/layouts/AppLayout.jsx` | Sidebar, top bar and logout for logged-in pages; collapses to a menu on phones. |
| `src/components/ui/*` | `Button`, `Input`, `Card`, `Alert`, `PageLoader`: the same look everywhere. |
| `src/utils/validators.js` | The same form rules as the server, for instant feedback. |
| `src/pages/public/*` | Landing, About, Login, Register. |
| `src/pages/DashboardPage.jsx` | Profile summary and credit balance from the API. |

## Login flow, step by step

1. The user submits the form; `validateLogin` checks it in the browser.
2. `AuthContext.login` calls `POST /api/auth/login`.
3. The server sets the HTTP-only cookie and returns the user; the context stores the user.
4. The page navigates to `/dashboard` (or to the page the user tried to open before).
5. On a page refresh, `AuthContext` calls `/api/auth/me`; the cookie proves who the user is.

## Rule: no dead links

The sidebar lists only pages that work. Each later module adds its own link.

## Running it

```bash
cd client
npm install
npm run dev     # http://localhost:5173 (start the server first)
npm run build   # production build in dist/
```
