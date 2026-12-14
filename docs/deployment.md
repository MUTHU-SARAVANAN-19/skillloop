# Deployment guide

Database on **MongoDB Atlas**, API on **Render**, client on **Vercel**. The free tiers of all three are enough.

## How the pieces connect

```
Browser ──► https://your-app.vercel.app            (React build, served by Vercel)
        └─► https://your-app.vercel.app/api/...    (Vercel rewrite forwards to Render)
                     └─► https://skillloop-api.onrender.com/api/...  (Express)
                                  └─► MongoDB Atlas
```

Because the browser only ever talks to the Vercel domain, the login cookie is a normal first-party
cookie (`SameSite=Lax; Secure; HttpOnly`). Browsers such as Safari block third-party cookies by default,
and the rewrite means the app never relies on one.

## 1. MongoDB Atlas

1. Create a free cluster. Atlas clusters are replica sets, which the credit transactions need.
2. **Database Access:** add a database user with a strong password.
3. **Network Access:** allow Render's outbound IP addresses (shown in the Render service's settings),
   or `0.0.0.0/0` for a demo. This is less safe; rely on the strong password and note it as a limitation.
4. Copy the connection string, adding a database name:
   `mongodb+srv://USER:PASSWORD@cluster.xxxxx.mongodb.net/skillloop?retryWrites=true&w=majority`

## 2. API on Render

1. Push the repository to GitHub.
2. In Render: **New > Blueprint**, choose the repository. `render.yaml` creates the `skillloop-api` service.
3. Fill in `MONGODB_URI` (from Atlas) and `CLIENT_ORIGIN` (your Vercel URL; you can update it after step 3).
   `JWT_SECRET` is generated automatically.
4. After the first deploy, open `https://<service>.onrender.com/api/health`; it should show
   `"database": "connected"`.
5. Seed data once from your computer with the production URI:
   ```bash
   cd server
   MONGODB_URI="<atlas uri>" JWT_SECRET="<any 32+ chars>" npm run seed:skills
   MONGODB_URI="<atlas uri>" JWT_SECRET="<any 32+ chars>" ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=StrongPass123 npm run seed:admin
   ```

Note: Render's free tier sleeps when idle, so the first request after a pause can take up to about a minute.
Open `/api/health` a few minutes before a demo.

## 3. Client on Vercel

1. In `client/vercel.json`, replace `YOUR-RENDER-SERVICE` with your Render service name. Commit and push.
2. In Vercel: **Add New > Project**, import the repository, set **Root Directory** to `client`.
   Framework: Vite (detected). Build command `npm run build`, output `dist`.
3. Leave `VITE_API_URL` unset, so the client calls `/api` and the rewrite forwards it.
4. Deploy, then put the Vercel URL into Render's `CLIENT_ORIGIN` and redeploy the API.

## 4. Check the deployment

- [ ] `/api/health` on Render shows the database connected
- [ ] Register on the Vercel URL, refresh the page and stay logged in (the cookie works)
- [ ] Run the Postman collection with `baseUrl` set to `https://your-app.vercel.app/api`
- [ ] Log in as the seeded admin and open `/admin`
- [ ] Add the live URL to the README

## Fallback without the rewrite

If you must call Render directly from the browser, set `VITE_API_URL=https://<service>.onrender.com/api`
in Vercel and `COOKIE_SAMESITE=none` in Render. This makes the cookie third-party, which some browsers block,
so the rewrite is the recommended setup.
