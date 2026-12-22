# ScholarTrack / ScholarSathi — Full-Stack Indian Scholarship Finder & Eligibility Checker

> **All-India Scholarship Discovery, Deterministic Eligibility Checking, Document Guidance & 10-Stage Application Tracking**

ScholarTrack (built on the ScholarSathi design system) is a complete **full-stack** web application built with **HTML5, CSS3, Vanilla JavaScript, Node.js, Express.js, and MongoDB Atlas / Mongoose** — covering **Central Government / NSP schemes, all 28 Indian States, all 8 Union Territories, Private / Corporate CSR, NGO / Foundations / Trusts, Bank Education Scholarships, and University Scholarships** (146 unique genuine scheme records + 41 official portal source records).

---

## Data Transparency & Honesty Rules

This application strictly avoids fake claims or fabricated government data:

- **Genuine Schemes & Official Portals:** Every record links to an authentic official government, university, bank, or foundation URL (`scholarships.gov.in`, `myscheme.gov.in`, `scholarship.up.gov.in`, `mahadbt.maharashtra.gov.in`, etc.).
- **No Fake Deadlines:** Because most Indian scholarship portals do not provide open public REST APIs, cycle opening/closing dates are **not invented**. Where live cycle dates are not verified via an authorized feed, `lastDate` is stored as `null` and displayed transparently as **`Deadline Not Verified`**.
- **No Fake API Claims:** Official sources without a public API are explicitly labeled **`Manually Updated`** (or `Verification Pending` / `Source Unavailable`).
- **No Fake Verification:** Documents marked as **`Uploaded`** by a student are clearly labeled *Not Verified* — only an authorized admin action can mark them **`Verified`**.
- **No Fake Portal Sync:** Stages updated manually in the 10-stage Application Tracker are always labeled **`User Updated`**. The platform never collects external portal passwords, OTPs, or banking PINs.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | HTML5, CSS3 (responsive blue & white theme), Vanilla JavaScript (ES6+) |
| **Backend** | Node.js, Express.js REST API, Helmet, CORS, Rate Limiting, Cookie Parser |
| **Database** | MongoDB Atlas (or Local MongoDB) with Mongoose ODM |
| **Auth & Security** | `bcryptjs` password hashing (12 rounds), JWT in **HttpOnly** cookie (`SameSite=Lax`), RBAC (`student` / `admin`) |
| **Scheduler** | `node-cron` daily data-review check (for configured APIs & stale manual records) |

---

## Website Pages (15 Pages)

| Page | Access | Purpose |
|---|---|---|
| `index.html` | Public | Homepage with live MongoDB counts, quick search & featured schemes |
| `about.html` | Public | Mission, honest data policy, architecture & disclaimer |
| `scholarships.html` | Public | One National Search across Central, 28 States, 8 UTs & Private schemes |
| `scholarship-details.html` | Public | Full scheme specs, inline eligibility check, save & track buttons |
| `states.html` | Public | Official portal directory for Central + 28 States + 8 UTs + Private |
| `eligibility.html` | Public / Logged-in | 3-step wizard calling deterministic `POST /api/eligibility/check` |
| `documents.html` | Public / Logged-in | Document guides, e-District portals & per-user checklist |
| `contact.html` | Public | Contact Us form persisted to MongoDB |
| `register.html` | Public | Real registration saved to MongoDB with bcrypt hashing |
| `login.html` | Public | Real login issuing secure HttpOnly session cookie |
| `dashboard.html` | **Protected** | Live stats, matches, saved schemes, deadlines, notifications & activity |
| `saved-scholarships.html` | **Protected** | Manage bookmarked scholarships |
| `applications.html` | **Protected** | 10-stage Application Tracker (`User Updated`) with timeline history |
| `profile.html` | **Protected** | Edit personal, academic, category & income criteria |
| `admin.html` | **Admin Only (RBAC)** | Scholarships CRUD, Official Sources manager, Users & Contact Messages |

---

## Project Folder Structure

```text
project ai/
├── index.html, about.html, scholarships.html, scholarship-details.html
├── states.html, eligibility.html, documents.html, contact.html
├── login.html, register.html, dashboard.html, saved-scholarships.html
├── applications.html, profile.html, admin.html
├── css/
│   ├── style.css            # Design tokens & responsive base styles
│   ├── components.css       # Header, cards, badges, modals, timeline, state grid
│   └── dashboard.css        # Student & Admin dashboard shell styles
├── js/
│   ├── ui-constants.js      # Dropdown constants (36 States/UTs, levels, categories)
│   ├── api-client.js        # Fetch client with credentials:'include' (HttpOnly cookies)
│   ├── main.js              # Session state, XSS escaping, badges, toasts, auth guards
│   ├── auth.js              # Login & registration forms
│   ├── scholarships.js      # National search, filters, sorting, save
│   ├── scholarship-details.js
│   ├── states.js            # All-India official portals & API status directory
│   ├── eligibility.js       # Server-backed 3-step eligibility checker
│   ├── documents.js         # Guides & Pending/Ready/Uploaded checklist
│   ├── dashboard.js         # Protected student dashboard
│   ├── saved.js             # Saved scholarships page
│   ├── applications.js      # 10-stage application tracker
│   ├── profile.js           # User profile editor
│   ├── contact.js           # Contact Us form
│   └── admin.js             # RBAC Admin CRUD panel
└── backend/
    ├── config/db.js         # MongoDB Atlas / Local Mongoose connection
    ├── models/              # 9 Mongoose models (User, Scholarship, SavedScholarship, EligibilityRecord, Application, DocumentChecklist, Notification, ScholarshipSource, ContactMessage)
    ├── controllers/         # REST API controllers
    ├── routes/              # Express route modules
    ├── middleware/          # authMiddleware, adminMiddleware, dbCheckMiddleware, errorMiddleware
    ├── services/sourceSyncService.js  # Honest scheduled source review check
    ├── utils/               # eligibilityEngine, deadlineUtils, validators, safeHelpers
    ├── seed/                # scholarshipsData.js (146 schemes), sourcesData.js (41 portals), documentsData.js, seed.js
    ├── tests/               # unit.test.js & integration.test.js
    ├── server.js            # Express API + static frontend server
    ├── package.json
    └── .env.example
```

---

## Step-by-Step Setup Instructions

### 1. Install Backend Dependencies
```bash
cd backend
npm install
```

### 2. Configure MongoDB Atlas (or Local MongoDB)
1. Copy `backend/.env.example` to `backend/.env`:
   ```bash
   copy backend\.env.example backend\.env
   ```
   *(Never commit `backend/.env` to GitHub — it is already ignored by `.gitignore`.)*
2. **Option A — MongoDB Atlas (Cloud, Recommended):**
   - Go to https://www.mongodb.com/atlas and create a free M0 cluster.
   - Create a database user (username + password) under *Database Access*.
   - Under *Network Access*, allow your IP (or `0.0.0.0/0` temporarily for classroom demo).
   - Click *Connect → Drivers*, copy the connection string, and paste it into `backend/.env`:
     ```env
     MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/scholartrack?retryWrites=true&w=majority
     ```
3. **Option B — Local MongoDB:**
   - Start your local MongoDB service and use:
     ```env
     MONGODB_URI=mongodb://127.0.0.1:27017/scholartrack
     ```
4. **Option C — Classroom Demo Without MongoDB Running (Explicit Temporary Mode):**
   - Set `ALLOW_IN_MEMORY_FALLBACK=true` in `backend/.env`. *(Data resets when the server stops, and the console warns loudly.)*
5. Set a strong random `JWT_SECRET` (at least 32 characters) in `backend/.env`.

### 3. Seed the Database (146 Scholarships + 41 Sources + Demo Accounts)
```bash
cd backend
npm run seed
```
This script is **idempotent** (safe to run multiple times without creating duplicate records).

### 4. Start the Full-Stack Server
```bash
cd backend
npm start
```
Then open your browser to:
- **Website:** `http://localhost:5000`
- **API Health Check:** `http://localhost:5000/api/health`

*(Since Express serves both `/api/*` and the frontend HTML/CSS/JS files from the same origin, HttpOnly cookies work seamlessly with zero CORS hassle.)*

---

## Pre-Seeded Demo Accounts (Created by `npm run seed`)

| Role | Email | Default Password |
|---|---|---|
| **Demo Student** | `aman.verma@example.in` | `Scholar@2026` |
| **Admin** | `admin@scholartrack.in` | `Admin@2026` |

*(Change these in `backend/.env` before deploying publicly.)*

---

## REST API Reference

### Authentication
- `POST /api/auth/register` — Register new student (bcrypt hash + HttpOnly cookie)
- `POST /api/auth/login` — Authenticate user (HttpOnly cookie)
- `POST /api/auth/logout` — Clear HttpOnly session cookie
- `GET /api/auth/me` — Get authenticated user (Protected)

### Scholarships & Sources
- `GET /api/scholarships` — National search (`search`, `state`, `onlyState`, `course`, `educationLevel`, `category`, `providerCategory`, `provider`, `maxIncome`, `status`, `gender`, `featured`, `sortBy`, `page`, `limit`)
- `GET /api/scholarships/stats` — Live DB summary statistics
- `GET /api/scholarships/:id` — Single scheme by ObjectId or slug
- `POST /api/scholarships` — Create scheme (Admin only)
- `PUT /api/scholarships/:id` — Update scheme (Admin only)
- `DELETE /api/scholarships/:id` — Delete scheme (Admin only)
- `GET /api/sources` — State-wise/Central/Private official portal registry
- `PUT /api/sources/:id` — Update source/API status (Admin only)
- `POST /api/sources/review` — Trigger honest source review check (Admin only)

### Eligibility, Saved, Applications, Documents & User
- `POST /api/eligibility/check` — Deterministic rule evaluation (saves history if logged in)
- `GET /api/eligibility/history` — Logged-in user's check history (Protected)
- `POST /api/saved-scholarships` / `GET /api/saved-scholarships` / `DELETE /api/saved-scholarships/:id` (Protected)
- `POST /api/applications` / `GET /api/applications` / `GET /api/applications/:id` / `PUT /api/applications/:id` / `DELETE /api/applications/:id` (Protected, 10 stages, `User Updated`)
- `GET /api/users/profile` / `PUT /api/users/profile` / `GET /api/users/dashboard` (Protected)
- `GET /api/documents` / `GET /api/documents/checklist` / `PUT /api/documents/checklist` (blocks student self-`Verified`)
- `GET /api/notifications` / `PUT /api/notifications/:id/read` / `PUT /api/notifications/read-all` (Protected)
- `POST /api/contact` — Submit Contact Us message to MongoDB

### Admin (RBAC Protected)
- `GET /api/admin/overview`
- `GET /api/admin/users` / `PUT /api/admin/users/:id`
- `GET /api/admin/messages` / `PUT /api/admin/messages/:id`
- `PUT /api/admin/documents/:id/verify`

---

## Automated Testing Report

Run both suites with:
```bash
cd backend
npm test
```

Latest verified test results:
- **Unit Tests (`npm run test:unit`):** **14 passed, 0 failed** (36/36 States & UTs coverage, 100+ unique schemes, Eligible / Not Eligible / Needs Verification logic, deadline statuses, validators)
- **Integration Tests (`npm run test:integration`):** **20 passed, 0 failed** (DB disconnected 503 check, registration, duplicate 409, wrong password 401, HttpOnly cookie check, profile persistence, eligibility history, save/remove, doc self-verify 403 block, 10-stage app tracker `User Updated`, RBAC admin 403 block, admin CRUD, contact message persistence, 404 handling, logout cookie clear)
- **Frontend Smoke Check:** **15/15 HTML pages returned HTTP 200**, `/backend/.env.example` blocked with **HTTP 403**, and all frontend JS files passed `node --check`.

---

## MCA Project Viva Demonstration Flow

1. **Architecture & Security:** Show `backend/config/db.js`, `models/User.js` (bcrypt hook), and `middleware/authMiddleware.js` (HttpOnly cookie JWT). Mention why we never store tokens in `localStorage`.
2. **All-India Coverage & Transparency:** Open `http://localhost:5000/states.html` and explain why manual portal status is honestly shown instead of fake APIs.
3. **Smart Search:** Open `scholarships.html`, filter by `State: Uttar Pradesh` and `Course: MCA`, showing real MongoDB results.
4. **Auth Flow:** Register a brand-new student on `register.html`, try registering the same email again (409 error), log out, then log in.
5. **Deterministic Eligibility Engine:** Open `eligibility.html`, run a check with missing fields (show **`Needs Verification`**), then complete fields (show **`Eligible`** / **`Not Eligible`** with matched/unmatched/missing breakdown).
6. **Documents & 10-Stage Tracker:** Mark a document as `Uploaded` (note it explicitly says *Not Verified*), save a scholarship, add it to `applications.html`, and advance a stage (labeled **`User Updated`**).
7. **Admin RBAC:** Show that a student gets `403 Forbidden` on admin routes, then log in as Admin and add/edit a scholarship live in MongoDB on `admin.html`.
