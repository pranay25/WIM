# Jhalawar Works Management System (WMS)

### JVVNL — Jhalawar Vidyut Vitran Nigam Limited

A full-stack web application for managing work estimates, sanctions, material management, store operations, and budget control for Jhalawar District Electricity Distribution Company.

---

## Tech Stack


| Layer    | Technology                                         |
| -------- | -------------------------------------------------- |
| Frontend | React.js + Tailwind CSS                            |
| Backend  | Node.js + Express.js                               |
| Database | **PostgreSQL** (local Docker or Render; see below) |
| ORM      | Prisma                                             |
| Auth     | JWT (Role-Based)                                   |
| PDF      | PDFKit                                             |
| Email    | Nodemailer                                         |


---

## Quick Start (local development)

You need **Node.js** and a **PostgreSQL** instance (easiest: Docker).

### 0. Start PostgreSQL (example with Docker)

```bash
docker run --name wms-pg -e POSTGRES_PASSWORD=devpass -e POSTGRES_DB=jhalawar_wms -p 5432:5432 -d postgres:16
```

### 1. Backend

```bash
cd jhalawar-wms/backend
# Copy .env.example to .env, then set:
#   DATABASE_URL="postgresql://postgres:devpass@localhost:5432/jhalawar_wms"
#   JWT_SECRET="any-long-string-for-local-dev"

npm install
npm run db:setup 
```

`db:setup` runs migrations, generates the Prisma client, and seeds demo users.

### 1b. Without Docker

Use any PostgreSQL 14+ host and set `DATABASE_URL` in `backend/.env` (see `backend/.env.example`).

### 2. Frontend

```bash
cd jhalawar-wms/frontend
npm install
```

### 3. Run the app

**Terminal 1 — backend:**

```bash
cd jhalawar-wms/backend
npm run dev
```

**Terminal 2 — frontend:**

```bash
cd jhalawar-wms/frontend
npm start
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## Demo Login Credentials


| Role                         | Email                                   | Password  |
| ---------------------------- | --------------------------------------- | --------- |
| SE (Superintending Engineer) | [se@jvvnl.com](mailto:se@jvvnl.com)     | Admin@123 |
| EE (Executive Engineer)      | [ee@jvvnl.com](mailto:ee@jvvnl.com)     | Admin@123 |
| AO (Accounts Officer)        | [ao@jvvnl.com](mailto:ao@jvvnl.com)     | Admin@123 |
| AE (Assistant Engineer)      | [ae@jvvnl.com](mailto:ae@jvvnl.com)     | Admin@123 |
| ACOS (Store)                 | [acos@jvvnl.com](mailto:acos@jvvnl.com) | Admin@123 |
| JE (Junior Engineer)         | [je@jvvnl.com](mailto:je@jvvnl.com)     | Admin@123 |


---

## Complete Workflow

```
JE Creates Estimate (SLD attachment; Deposit Work: budget head DW)
    ↓
JE Submits → AE Reviews → Forward to AO (required)
    ↓
AO Sets Final Budget Head (can change) → Clears
    ↓
SE/EE Sanctions with Sanction No, Date & T&C attachment
    ↓
AO Generates WIM (Deposit Work: code "DW")
    ↓
JE Raises Indent (Deposit Work: deposit receipt + receipt no/date required)
    ↓
JE Submits → AE Reviews → AE Submits to ACOS
    ↓
ACOS Issues Material (SIN) → AO Budget Debit
    ↓
SRN → ATD (Partially_Paid / Complete_Paid) → Asset Created
```

---

## Features

### Desktop vs mobile layout (first visit)

On the **first** open of the site, users choose **Desktop / Laptop** or **Mobile / Tablet**. The choice is saved in the browser and:

- **Desktop:** Sidebar navigation (expand/collapse), compact layout.
- **Mobile:** Slide-out menu, **bottom shortcuts** (Home, Estimates, WIM, Menu), larger tap targets, login fields sized for touch.

Users can **switch layout** anytime from the sidebar footer (**Switch to mobile** / **Switch to desktop**).

---

### Role-Based Access Control

- **JE**: Create estimates, raise indents, view WIMs
- **AE**: Approve/forward estimates, manage sub-division
- **EE**: Review, sanction within DOP, view reports  
- **AO**: Budget management, WIM generation, SIN debit
- **SE**: Sanction high-value works, circle-level reports
- **ACOS**: Manage store, SRN/SIN, inventory management

### Business Rules

1. WIM number must exist before raising material indent
2. **Deposit Work**: Work type in estimates; budget head fixed as DW; WIM uses "DW"; indent requires deposit receipt, receipt no & date
3. **AO before sanction**: Estimate forwarded to AO; AO sets final budget head; then SE/EE sanction with sanction no, date and T&C file
4. **ATD payment**: Partially_Paid (ATD < SRN, remaining balance); Complete_Paid (ATD ≥ SRN)
5. **AO Reports**: ATD, Asset, WIM, SIN, SRN export to CSV/PDF. **Admin**: Full database export CSV/JSON
6. Stock availability checked before issuing materials
7. WIM format: `FY/BudgetHeadCode/SubDivCode/SerialNo` (Deposit Work: code DW)
8. Serial number resets per Budget Head + Sub Division + FY

### PDF Generation

- Estimate PDF (with JPR5-969 summary)
- WIM Broadcast PDF
- Store Issue Note (SIN) PDF - 3 copies
- 

### Email Notifications (10 events)

- Store Receive Note (SRN) PDF

- Estimate submitted → AE
- Estimate approved by AE → EE
- Estimate approved by EE → AO (budget check)
- Work sanctioned → all hierarchy + ACOS (with WIM)
- WIM generated → JE, AE, ACOS
- Indent submitted → ACOS
- Material issued (SIN) → AO (for debit)
- ATD received → ACOS (for verification)
- ATD verified → AO (for booking)

---

## API Endpoints


| Module       | Endpoints                                                                               |
| ------------ | --------------------------------------------------------------------------------------- |
| Auth         | POST /api/auth/login, /logout, /change-password                                         |
| Users        | GET/POST/PUT/DELETE /api/users                                                          |
| Budget Heads | GET/POST/PUT /api/budget-heads                                                          |
| Store Rates  | GET/POST/PUT /api/store-rates                                                           |
| Inventory    | GET/PUT /api/inventory                                                                  |
| DOP          | GET/POST/PUT/DELETE /api/dop                                                            |
| Estimates    | GET/POST/PUT + submit/approve/reject/pdf                                                |
| WIM          | GET/POST/PUT + pdf/validate                                                             |
| Indents      | GET/POST/PUT + submit                                                                   |
| SRN          | GET/POST/PUT + pdf                                                                      |
| SIN          | GET/POST/PUT + debit/pdf                                                                |
| ATD          | GET/POST/PUT                                                                            |
| Assets       | GET/POST/PUT                                                                            |
| Calculator   | GET/POST/PUT                                                                            |
| Reports      | budget-utilization, works-by-subdivision, inventory, pending-approvals, dashboard-stats |


---

## Database (PostgreSQL)

- **Connection:** Set `DATABASE_URL` in `backend/.env` (see `.env.example`).
- **Migrations:** `backend/prisma/migrations/` — production uses `npx prisma migrate deploy` (see Render start command in **HOSTING.md**).
- **Reset (local):** Drop/recreate the database or use a new database name, then `npx prisma migrate dev` and `npm run db:seed`.
- **View data:** `cd backend && npm run db:studio`

19 tables covering:

- User management with hierarchy
- Budget head tracking
- Material catalog with rates
- Real-time inventory
- Estimate lifecycle management
- WIM register
- Material indents, SRN, SIN
- ATD and Asset register
- JPR5-969 Calculator

---

## Hosting online (PostgreSQL + Render + Firebase)

**Full step-by-step guide:** **[HOSTING.md](./HOSTING.md)** — ordered for first-time setup:

1. Push code to **GitHub**
2. Create **PostgreSQL** on Render → link it to a **Web Service** (`DATABASE_URL` is set automatically)
3. Deploy **API**; run **seed** once in Render Shell
4. Build **frontend** with `REACT_APP_API_URL` → **Firebase Hosting**

Spark plan = static hosting only; the API always runs on **Render** with **PostgreSQL** (not SQLite).

---

## zProject Structure

```
jhalawar-wms/
├── HOSTING.md                 # Step-by-step deploy (Firebase + Render)
├── firebase.json              # Firebase Hosting (SPA rewrites)
├── .firebaserc                # Firebase project id (edit before deploy)
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma     # 19-table database schema
│   │   └── seed.js           # Demo data seeder
│   └── src/
│       ├── middleware/
│       │   └── auth.js       # JWT authentication
│       ├── routes/           # 14 route files
│       ├── utils/
│       │   ├── emailService.js  # 10 email notifications
│       │   └── pdfGenerator.js  # 4 PDF templates
│       └── server.js
└── frontend/
    ├── .env.production.example  # Template for REACT_APP_API_URL when deploying
    └── src/
        ├── context/          # Auth, Toast, DevicePreference
        ├── components/       # Reusable UI components
        ├── pages/            # 25+ pages
        └── utils/            # API + helpers
```

---

*Built for Jhalawar JVVNL by WMS Development Team*