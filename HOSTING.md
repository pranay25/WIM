# Serious deployment: PostgreSQL + Render + Firebase

This guide assumes you are starting **from scratch** (no Render or Firebase yet).  
The database is **PostgreSQL** on Render — data persists and is suitable for production.

**What you will have at the end**

| Piece | Where | URL |
| ----- | ----- | --- |
| **PostgreSQL** | Render (free tier) | Internal URL only (used by API) |
| **API** (Node + Express + Prisma) | Render Web Service | `https://your-api.onrender.com` |
| **Website** (React build) | Firebase Hosting (Spark) | `https://your-project.web.app` |

**Order matters:** create **PostgreSQL first**, then **Web Service** (link the DB), then **Firebase** after the API URL exists.

---

## Part 0 — Prepare your code (GitHub)

### Step 0.1 — Tools

Install **Node.js (LTS)**, **Git**, and later **Firebase CLI**:

```bash
npm install -g firebase-tools
```

### Step 0.2 — Accounts

- [GitHub](https://github.com/signup)  
- [Render](https://render.com) (sign in with GitHub)  
- [Firebase](https://console.firebase.google.com) (Google account)

### Step 0.3 — Push the repo to GitHub

From the `jhalawar-wms` folder:

```bash
git init
git add .
git commit -m "Jhalawar WMS"
```

Create an **empty** repository on GitHub, then:

```bash
git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
git branch -M main
git push -u origin main
```

> This project uses **PostgreSQL** in `schema.prisma`. Migrations live in `backend/prisma/migrations/` (`postgresql` provider). Render will run `prisma migrate deploy` on each deploy.

---

## Part 1 — Create PostgreSQL on Render (do this first)

### Step 1.1 — New PostgreSQL database

1. Open [dashboard.render.com](https://dashboard.render.com).  
2. **New +** → **PostgreSQL**.  
3. Fill in:
   - **Name:** e.g. `   
   - **Database:** e.g. `jhalawar_wms` (or leave default)
   - **Region:** same region you will use for the Web Service
   - **Plan:** **Free** (or paid if you upgrade later)
4. Click **Create Database** and wait until status is **Available**.

### Step 1.2 — Copy connection strings

Open your PostgreSQL instance → **Connections**:

| Use | Which string |
| --- | ------------ |
| **Render Web Service** (API on Render) | **Internal Database URL** |
| **Your PC** (optional: run migrations / seed from laptop) | **External Database URL** |

They look like:

```text
postgresql://USER:PASSWORD@HOST:5432/DATABASE
```

- Render often appends `?sslmode=require` — keep it.  
- **Do not** commit these URLs to Git. Use Render **Environment** only.

**Keep this tab open** — you will attach this database to the Web Service in Part 2.

---

## Part 2 — Create the Web Service (API) on Render

### Step 2.1 — New Web Service

1. **New +** → **Web Service**.  
2. **Connect** your GitHub account and select the **`jhalawar-wms`** repository.  
3. Click **Connect**.

### Step 2.2 — Link PostgreSQL (best way)

On the Web Service creation form:

1. Scroll to **Environment** or look for **Add database** / **Link database**.  
2. **Link** the PostgreSQL instance you created in Part 1.

Render will automatically add an environment variable:

```text
DATABASE_URL = <Internal Database URL>
```

You **do not** need to paste `DATABASE_URL` manually if linking worked.

### Step 2.3 — Service settings

| Setting | Value |
| -------- | ----- |
| **Name** | e.g. `jhalawar-wms-api` |
| **Region** | Same as the database |
| **Branch** | `main` |
| **Root Directory** | `backend` |
| **Runtime** | `Node` |
| **Build Command** | `npm install && npx prisma generate` |
| **Start Command** | `npx prisma migrate deploy && node src/server.js` |

### Step 2.4 — Other environment variables

Add these in **Environment** (in addition to `DATABASE_URL` from the link):

| Key | Value |
| --- | ----- |
| `JWT_SECRET` | Long random string. Generate locally: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `PORT` | `5000` |
| `NODE_ENV` | `production` |
| `FRONTEND_URL` | For the **first** deploy you can use `http://localhost:3000`. **After** Firebase is live (Part 4), change to: `https://YOUR_PROJECT_ID.web.app,https://YOUR_PROJECT_ID.firebaseapp.com` and **redeploy**. |

### Step 2.5 — Deploy

Click **Create Web Service**. Watch **Logs**:

- `prisma migrate deploy` should apply migration `20260303120000_postgresql_init`.  
- If it fails, check that `DATABASE_URL` is set and the DB is **Available**.

### Step 2.6 — Health check

Open in a browser:

```text
https://YOUR-SERVICE.onrender.com/api/health
```

You should see JSON with `"status":"OK"`.

### Step 2.7 — Seed demo users (one time)

1. In Render → your Web Service → **Shell**.  
2. The shell usually starts in the **backend** folder (because **Root Directory** is `backend`). Run:

```bash
node prisma/seed.js
```

If that fails, run `pwd` and `ls` — `prisma/seed.js` must exist in the current directory or one level up from your repo layout.

Default admin: **admin@jvvnl.com** / **Admin@123** (see `prisma/seed.js` for others).

---

## Part 3 — Point the React app at your API

The API base URL for the browser is:

```text
https://YOUR-SERVICE.onrender.com/api
```

### Step 3.1 — Production env file

1. In your project: `frontend/.env.production.example` → copy to **`frontend/.env.production`**.  
2. Set:

```env
REACT_APP_API_URL=https://YOUR-SERVICE.onrender.com/api
```

(No trailing slash after `/api`.)

### Step 3.2 — Build (on your PC)

```bash
cd jhalawar-wms/frontend
npm install
npm run build
```

If this succeeds, `frontend/build` is ready for Firebase.

---

## Part 4 — Firebase Hosting (frontend only, Spark)

### Step 4.1 — Firebase project

1. [Firebase Console](https://console.firebase.google.com) → **Add project**.  
2. Hosting only — **Blaze billing is not required** for Hosting.

### Step 4.2 — Enable Hosting

**Build** → **Hosting** → **Get started** (you can skip SDK copy steps).

Note your **Project ID** (e.g. `my-wms-abc`).

### Step 4.3 — CLI

```bash
firebase login
```

### Step 4.4 — Project id in repo

Edit **`jhalawar-wms/.firebaserc`**: replace `YOUR_FIREBASE_PROJECT_ID` with your real Project ID.

### Step 4.5 — CORS on Render (important)

In Render → Web Service → **Environment**, set:

```text
FRONTEND_URL=https://YOUR_PROJECT_ID.web.app,https://YOUR_PROJECT_ID.firebaseapp.com
```

**Save**, then **Manual Deploy** → **Deploy latest commit** so the API reloads with new CORS.

### Step 4.6 — Deploy Hosting

From **`jhalawar-wms`** (repo root, where `firebase.json` is):

```bash
firebase deploy --only hosting
```

Your site: `https://YOUR_PROJECT_ID.web.app`

### Step 4.7 — Test

1. Open the Firebase URL.  
2. Choose Desktop/Mobile, then log in with seeded credentials.

---

## Part 5 — Checklist

- [ ] PostgreSQL **Available** on Render  
- [ ] Web Service **linked** to PostgreSQL (`DATABASE_URL` present)  
- [ ] Deploy logs show **migrate deploy** success  
- [ ] `/api/health` works  
- [ ] **Seed** ran once  
- [ ] `frontend/.env.production` has correct `REACT_APP_API_URL`  
- [ ] `npm run build` then `firebase deploy --only hosting`  
- [ ] `FRONTEND_URL` on Render includes **both** `.web.app` and `.firebaseapp.com`  
- [ ] Login works on the live Firebase URL  

---

## Local development with PostgreSQL

SQLite is **no longer** used in `schema.prisma`. For local work you need any PostgreSQL, for example:

**Docker (one line):**

```bash
docker run --name wms-pg -e POSTGRES_PASSWORD=devpass -e POSTGRES_DB=jhalawar_wms -p 5432:5432 -d postgres:16
```

**`backend/.env`:**

```env
DATABASE_URL="postgresql://postgres:devpass@localhost:5432/jhalawar_wms"
JWT_SECRET="local-dev-secret"
FRONTEND_URL="http://localhost:3000"
```

Then:

```bash
cd backend
npm install
npx prisma migrate dev
npx prisma generate
node prisma/seed.js
npm run dev
```

```bash
cd frontend
npm start
```

---

## Troubleshooting

| Issue | Fix |
| ----- | --- |
| `migrate deploy` fails | Confirm `DATABASE_URL`; use **Internal** URL on Render; DB must allow SSL (`sslmode=require`). |
| Prisma P1001 connection | Wrong host/port; firewall; use Internal URL from the **same** region. |
| CORS errors | Update `FRONTEND_URL` on Render; redeploy API. |
| Empty app / API errors | Rebuild frontend after changing `.env.production`; redeploy Hosting. |
| Free tier slow first request | Render spins down Web Service after idle; wait ~30–60 s. |

---

## Summary diagram

```
GitHub
  │
  ├─► Render PostgreSQL  ──link──►  Render Web Service (backend)
  │                                      │
  │                                      └── DATABASE_URL (auto)
  │
  └─► Your PC: npm run build (REACT_APP_API_URL → Render API)
              └── firebase deploy ──►  Firebase Hosting (static React)
```

For app features and roles, see **README.md**.
