# AppTrack — Internship & Job Application Tracker

A full-stack MERN app that helps students keep every internship and job application in one place: what stage each one is at, which deadlines are coming up, and how the search is going overall.

> Built as the practical assessment for the Software Developer Intern role at Frigga Cloud.

![Dashboard](docs/screenshots/dashboard.png)

## The problem

During placement season a student applies to dozens of companies through campus drives, LinkedIn, referrals and career pages. Within a few weeks it becomes hard to answer simple questions:

- Which companies have I applied to, and where is each one now?
- Which online assessment or interview is due this week?
- Am I getting responses, or do I need to change my approach?

Spreadsheets work at first but they lack structure (anyone can type "intervew"), do not show deadlines, and do not record how an application moved over time. AppTrack fixes that with a fixed pipeline, deadlines and a dashboard.

## Features

**Accounts**
- Sign up and log in with email and password (passwords hashed with bcrypt, sessions as JWTs)
- Each user only ever sees their own data, which the API enforces on every query
- Session is restored on reload, and an expired token logs the user out cleanly

**Applications**
- Add, view, edit and delete applications (company, role, status, job type, work mode, location, stipend, job link, applied date, deadline, notes)
- Fixed pipeline: Wishlist → Applied → Online Assessment → Interview → Offer / Rejected / Withdrawn
- Change status in one click from the list or the detail page
- **Status history**: every status change is recorded with a date and shown as a timeline
- Applied date fills itself in when an application moves past Wishlist

**Finding things**
- Search by company or role (debounced, case-insensitive)
- Filter by status and job type, sort by date, deadline or company
- Pagination, with filters kept in the URL so views can be bookmarked or shared

**Dashboard**
- Totals, in-progress count, OAs and interviews, and response rate
- Pipeline chart: each bar links to the filtered list
- Deadlines due in the next 7 days, and recently updated applications

**Quality**
- Validation on both client (instant feedback) and server (the real source of truth), with errors shown next to the right field
- One consistent JSON error format from the API, plus loading, empty and error states with Retry in the UI
- Responsive layout, labelled form fields and keyboard-friendly controls

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router, Axios, Vite, plain CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose |
| Validation | Zod (server), matching client-side checks |
| Auth & security | JWT, bcryptjs, Helmet, CORS, express-rate-limit on auth routes |
| Testing | Vitest, Supertest, mongodb-memory-server, React Testing Library |
| CI | GitHub Actions (tests and build on every push) |
| AI tool | Code0 VS Code extension |

## Architecture

```mermaid
flowchart LR
  subgraph Client [React app]
    Pages --> ApiLayer[api/ axios client]
    AuthContext --> ApiLayer
  end
  ApiLayer -- "JSON over HTTP + Bearer JWT" --> Routes
  subgraph Server [Express API]
    Routes --> MW[auth + validate middleware]
    MW --> Controllers --> Services --> Models
    ErrorHandler[central error handler]
  end
  Models --> DB[(MongoDB)]
```

The backend uses layers so each file has one job:

- **routes** map URLs to handlers and attach middleware
- **middleware** handles authentication (`requireAuth`), request validation (`validate(schema)`) and errors
- **controllers** read the request and send the response; they stay thin
- **services** hold the business logic (filtering, ownership checks, stats); they can be tested without HTTP
- **models** define the Mongoose schemas, indexes and hooks (password hashing, status history)

Errors from any layer are thrown and caught by one error handler, which turns them into `{ "error": { "message", "details?" } }` with the right status code (400, 401, 404, 409 or 500).

### Folder structure

```
apptrack/
├── server/
│   ├── src/
│   │   ├── config/        # env loading, DB connection
│   │   ├── models/        # User, Application (Mongoose)
│   │   ├── validators/    # Zod schemas for every request
│   │   ├── middleware/    # requireAuth, validate, errorHandler
│   │   ├── controllers/   # HTTP handlers
│   │   ├── services/      # business logic
│   │   ├── routes/        # Express routers
│   │   ├── utils/         # ApiError, constants
│   │   ├── app.js         # builds the Express app (used by tests)
│   │   ├── server.js      # connects to DB and starts listening
│   │   └── seed.js        # demo data
│   └── tests/
│       ├── unit/          # validators + HTTP pipeline with mocked DB
│       └── integration/   # full API against a real (in-memory) MongoDB
├── client/
│   └── src/
│       ├── api/           # axios instance, error normalising, endpoints
│       ├── context/       # AuthContext
│       ├── components/    # form, layout, badges, route guards…
│       ├── pages/         # Dashboard, Applications, Detail, Editor, Auth
│       ├── hooks/         # useDebounce
│       ├── utils/         # constants, date formatting, validation
│       └── __tests__/
└── docs/screenshots/
```

### Data model

**User**: `name`, `email` (unique, lowercase), `password` (bcrypt hash, never returned), timestamps.

**Application**: `user` (owner), `company`, `role`, `status`, `jobType`, `workMode`, `location`, `jobUrl`, `stipend`, `appliedDate`, `deadline`, `notes`, `statusHistory[{ status, changedAt }]`, timestamps. Indexed on `{ user, status, createdAt }` for the list query.

### API

All `/api/applications` routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check, including DB connection state |
| POST | `/api/auth/register` | Create account → `{ user, token }` |
| POST | `/api/auth/login` | Log in → `{ user, token }` |
| GET | `/api/auth/me` | Current user |
| GET | `/api/applications` | List. Query: `status`, `jobType`, `search`, `sortBy`, `order`, `page`, `limit` (max 50) |
| POST | `/api/applications` | Create |
| GET | `/api/applications/stats` | Dashboard numbers |
| GET | `/api/applications/:id` | One application |
| PATCH | `/api/applications/:id` | Update any fields |
| PATCH | `/api/applications/:id/status` | Change status only |
| DELETE | `/api/applications/:id` | Delete (204) |

Example validation error:

```json
{
  "error": {
    "message": "Validation failed",
    "details": [{ "field": "jobUrl", "message": "Job link must be an http(s) URL" }]
  }
}
```

## Setup and installation

**Prerequisites:** Node.js 20 or newer, and MongoDB, either installed locally ([Community Server](https://www.mongodb.com/try/download/community)) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
git clone https://github.com/<your-username>/apptrack.git
cd apptrack
npm run install:all          # installs server and client dependencies

cp server/.env.example server/.env
# edit server/.env: set MONGO_URI and a long random JWT_SECRET
```

`server/.env`:

| Variable | Example | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/apptrack` | MongoDB connection string |
| `JWT_SECRET` | long random string | Signs login tokens (required in production) |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin |

## Running the application

Use two terminals:

```bash
npm run dev:server     # API on http://localhost:5000
npm run dev:client     # React app on http://localhost:5173
```

Open http://localhost:5173 and sign up. To fill the app with sample data instead:

```bash
npm run seed           # creates demo@apptrack.dev / demo1234 with 6 applications
```

In development, Vite forwards `/api` requests to the Express server, so no extra CORS setup is needed. For a production build, run `npm run build` and set `VITE_API_URL` in `client/.env` to the deployed API URL.

## Testing

```bash
npm test                              # everything
npm run test:unit --prefix server     # fast, no database needed
npm run test:integration --prefix server
npm test --prefix client
```

- **Server unit tests (21):** Zod validators, and the full middleware pipeline (auth, validation, error mapping, 404s, malformed JSON) with the database layer mocked.
- **Server integration tests (24):** every endpoint against a real MongoDB: registration and login rules, ownership (user A gets 404 for user B's data), filters, regex-safe search, sorting, pagination, status history, clearing dates and the stats numbers. They use `mongodb-memory-server` by default (it downloads a MongoDB binary on first run), or set `MONGO_URI_TEST` to use your own instance.
- **Client tests (15):** form validation and submission, server errors shown on the right field, login flow, redirect of logged-out users, restoring and expiring sessions, and the dashboard's Retry.
- **CI:** GitHub Actions runs all of the above and a production build on every push.

### Bugs found and fixed during testing

- **Email with spaces rejected at sign-up.** In Zod 4, `z.email().trim()` checks the format *before* trimming, so `" me@mail.com "` failed. Fixed by trimming and lowercasing first and then checking the format (`z.string().trim().toLowerCase().pipe(z.email())`). A unit test covers it.
- **"Clear filters" briefly brought the old search back.** The debounced search value was written back to the URL after the filters were cleared, causing a flicker and an extra request. Fixed by syncing only when the debounced text changes.
- **Log out button on mobile.** On narrow screens it sat next to the logo instead of on the right; fixed in the CSS.

## Known limitations

- The JWT is kept in `localStorage`, which is simple but readable by any script on the page. A production version would use an httpOnly cookie with CSRF protection.
- No password reset or email verification.
- When sorting by deadline, applications without a deadline come first in ascending order (MongoDB puts nulls first).
- Search uses a case-insensitive regex. That is fine for one user's list, but it can't use an index and would need a text index at scale.
- Delete asks for confirmation through the browser's built-in dialog, and there is no undo.
- No reminders (email or push) for upcoming deadlines yet; the dashboard only shows them.

## Screenshots

| Applications list | Application detail |
| --- | --- |
| ![Applications](docs/screenshots/applications.png) | ![Detail](docs/screenshots/detail.png) |

| Validation | Login | Mobile |
| --- | --- | --- |
| ![Form validation](docs/screenshots/form-validation.png) | ![Login](docs/screenshots/login.png) | ![Mobile](docs/screenshots/mobile.png) |

<!-- Optional: add a short screen recording link here, e.g. a Loom or YouTube video of the main flows. -->

## AI development experience: Code0

<!--
  FILL THIS IN YOURSELF, from what you actually did in Code0.
  The evaluators also score "independent understanding", so describe real prompts,
  what Code0 suggested, what you changed or rejected, and how you checked it.
  Delete this comment when done.
-->

I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) throughout development. *(Write 2–3 sentences: how you generally used it, where it saved time, and where you still had to think for yourself.)*

### Tasks where I used Code0

#### 1. *(Task name, e.g. Understanding the request flow)*
- **What I asked Code0:**
- **How it helped:**
- **What I verified myself:**
- **Outcome:**

#### 2. *(Task name)*
- **What I asked Code0:**
- **How it helped:**
- **What I verified myself:**
- **Outcome:**

#### 3. *(Task name)*
- **What I asked Code0:**
- **How it helped:**
- **What I verified myself:**
- **Outcome:**

#### 4. *(optional)*

#### 5. *(optional)*

### What I learned about working with an AI coding tool

*(A few honest sentences: where it was reliable, where it was wrong, and how you checked its output.)*

## Author

**Shubham Ghanwat** — B.E. Computer Engineering, Dr. D. Y. Patil Institute of Technology, Pune
