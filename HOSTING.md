# Step-by-step hosting guide (free tier, no billing)

This app has **two parts**:

1. **Frontend** — React (static files). You can host on **Firebase Hosting** (Spark plan — free, no Cloud Functions).
2. **Backend** — Node.js + Express + Prisma + SQLite/DB. **Cannot** run on Firebase Spark without Cloud Functions. Use a **free** backend host (below uses **Render**).

You will get:

- A public **website URL** (Firebase) for the UI  
- A public **API URL** (Render) for login and data  

**Total cost:** $0 if you stay on free tiers.

---

## Part A — Prerequisites (do these first)

### Step A1: Install tools on your computer

| Tool | Why | Install |
|------|-----|---------|
| **Node.js** (LTS) | Build frontend, run backend locally | [nodejs.org](https://nodejs.org) |
| **Git** | Push code to GitHub | [git-scm.com](https://git-scm.com) |
| **Firebase CLI** | Deploy frontend | Run: `npm install -g firebase-tools` |

### Step A2: Create accounts (all free)

1. **GitHub** — [github.com/signup](https://github.com/signup)  
2. **Firebase** — [console.firebase.google.com](https://console.firebase.google.com) (Google account)  
3. **Render** — [render.com](https://render.com) (GitHub login is easiest)

### Step A3: Put the project on GitHub

1. Open a terminal in the project folder:
   ```bash
   cd jhalawar-wms
   ```
2. If Git is not initialized:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   ```
3. On GitHub, create a **new empty repository** (no README).  
4. Link and push (replace `YOUR_USER` and `YOUR_REPO`):
   ```bash
   git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
   git branch -M main
   git push -u origin main
   ```

---

## Part B — Host the backend on Render (free)

The API must be **HTTPS** so the Firebase site can call it (browsers block mixed content).

### Step B1: Create the Web Service

1. Go to [dashboard.render.com](https://dashboard.render.com) → **New +** → **Web Service**.  
2. **Connect** your GitHub repo.  
3. Select the repository and click **Connect**.

### Step B2: Configure the service

Use these values:

| Setting | Value |
|--------|--------|
| **Name** | e.g. `jhalawar-wms-api` |
| **Region** | Choose closest to you |
| **Branch** | `main` |
| **Root Directory** | `backend` |
| **Runtime** | `Node` |
| **Build Command** | `npm install && npx prisma generate` |
| **Start Command** | `npx prisma migrate deploy && node src/server.js` |

> **SQLite on Render:** The free filesystem is **ephemeral** (data can reset when the service restarts). For a serious deployment, use **PostgreSQL** on Render and set `DATABASE_URL` (see project `README.md` / Prisma docs). For a quick demo, SQLite may still work until the instance restarts.

### Step B3: Environment variables (Render → Environment)

Add:

| Key | Value |
|-----|--------|
| `JWT_SECRET` | Any long random string (e.g. run locally: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `PORT` | `5000` |
| `NODE_ENV` | `production` |
| `FRONTEND_URL` | **Add in Part D** after you know your Firebase URL (see Step D4). For first deploy you can temporarily use `http://localhost:3000` and update later. |

Click **Create Web Service** and wait until the deploy finishes.

### Step B4: Copy your API URL

1. Open your service on Render.  
2. Copy the URL at the top, e.g. `https://jhalawar-wms-api.onrender.com`  
3. Your **API base path** is:  
   `https://YOUR-SERVICE.onrender.com/api`  
   (Test in a browser: `https://YOUR-SERVICE.onrender.com/api/health` — should return JSON.)

**Note:** Free services **sleep** after ~15 minutes idle. The first request after sleep can take **30–60 seconds**.

---

## Part C — Build the frontend with the correct API URL

The React app bakes the API URL in at **build time**.

### Step C1: Create production env file

1. Open `jhalawar-wms/frontend/`.  
2. Copy `frontend/.env.production.example` to **`frontend/.env.production`**.  
3. Edit `.env.production`:

```env
REACT_APP_API_URL=https://YOUR-SERVICE.onrender.com/api
```

Replace `YOUR-SERVICE.onrender.com` with your real Render hostname **no trailing slash** after `/api`.

### Step C2: Build locally (recommended before Firebase)

```bash
cd jhalawar-wms/frontend
npm install
npm run build
```

If the build succeeds, you should see a `build` folder.

---

## Part D — Host the frontend on Firebase Hosting (Spark)

### Step D1: Create a Firebase project

1. [Firebase Console](https://console.firebase.google.com) → **Add project**.  
2. Follow the wizard (you can disable Google Analytics if you want).  
3. You do **not** need to enable **Blaze** billing for **Hosting only**.

### Step D2: Register Hosting

1. In the project, open **Build** → **Hosting** → **Get started**.  
2. You can skip the SDK snippets (we use CLI).  
3. Note your **Project ID** (e.g. `my-wms-123`).

### Step D3: Connect Firebase CLI

```bash
firebase login
```

### Step D4: Point the project at your Firebase ID

1. Open `jhalawar-wms/.firebaserc`.  
2. Replace `YOUR_FIREBASE_PROJECT_ID` with your real **Project ID**.

### Step D5: Set CORS on the backend

Your Firebase site will be served from:

- `https://YOUR_PROJECT_ID.web.app`  
- `https://YOUR_PROJECT_ID.firebaseapp.com`  

In **Render** → your Web Service → **Environment**, set:

```text
FRONTEND_URL=https://YOUR_PROJECT_ID.web.app,https://YOUR_PROJECT_ID.firebaseapp.com
```

(Comma-separated — the backend already supports multiple origins.)

**Save** and trigger **Manual Deploy** → **Deploy latest commit** so CORS updates.

### Step D6: Deploy Hosting

From the **`jhalawar-wms`** folder (repo root, where `firebase.json` is):

```bash
cd jhalawar-wms
firebase deploy --only hosting
```

When it finishes, Firebase prints your **Hosting URL**.

### Step D7: Test

1. Open `https://YOUR_PROJECT_ID.web.app`.  
2. You should see the **Desktop / Mobile** choice, then **Login**.  
3. Log in with seeded users (e.g. `admin@jvvnl.com` / `Admin@123` if you ran the seed on the server — run `node prisma/seed.js` in Render **Shell** if needed).

---

## Part E — After deployment checklist

- [ ] `https://YOUR-API.onrender.com/api/health` returns OK  
- [ ] `FRONTEND_URL` on Render includes both `.web.app` and `.firebaseapp.com`  
- [ ] `REACT_APP_API_URL` in `.env.production` matches Render URL + `/api`  
- [ ] Ran `npm run build` after any change to `.env.production`  
- [ ] Ran `firebase deploy --only hosting` after each new build  
- [ ] Database migrated on Render (`migrate deploy` in Start Command)  
- [ ] Seed run once if you need demo users (`node prisma/seed.js` in Render Shell)

---

## Troubleshooting

| Problem | What to do |
|--------|------------|
| **CORS error** in browser | Fix `FRONTEND_URL` on Render; redeploy backend. |
| **Network error** / API unreachable | Check `REACT_APP_API_URL`; rebuild frontend; redeploy Hosting. |
| **401 / login fails** | Set `JWT_SECRET` on Render; clear site data / try incognito. |
| **Blank page after deploy** | Check Firebase **Hosting** rewrite to `index.html` (already in `firebase.json`). |
| **First load very slow** | Normal on Render free tier (cold start). |

---

## Optional: change layout preference later

Users choose **Desktop** or **Mobile** on first visit. The choice is stored in the browser (`localStorage`). They can switch from the sidebar **Layout** section (**Switch to mobile** / **Switch to desktop**).

---

## Summary flow

```
GitHub repo
    ├── Render Web Service (backend)  →  https://xxx.onrender.com/api
    └── Firebase Hosting (frontend)   →  https://xxx.web.app
         ↑ built with REACT_APP_API_URL pointing to Render
```

For questions about **PostgreSQL** or **SQLite vs production**, see the main **README.md**.
