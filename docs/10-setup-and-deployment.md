# 10 · Setup & Deployment

| Field | Value |
| --- | --- |
| Status | Draft for review — Phase 0 baseline (nothing is runnable yet) |
| Version | 0.1.0 |
| Last updated | 2026-12-24 |
| Related | [Architecture](03-architecture.md), [Security & Privacy](07-security-and-privacy.md), [ADR-0003](adr/0003-local-disk-resume-storage.md) |

## 1. Current state

- The folder currently contains **documentation only**. No `client/`, `server/`, `package.json`, or environment files exist yet.
- Commands and environment variables below are the **planned contract**; Phase 1 creates the real scripts and `.env.example` files and updates this document with verified output.
- The development machine reports Node.js **v26.15.0**, npm **12.2.3**, and Git **2.56.1**. Phase 1 records the chosen Node LTS line in `.nvmrc`/`engines`, confirms compatibility, and commits lockfiles.

## 2. Prerequisites

| Tool | Requirement |
| --- | --- |
| Node.js + npm | Current LTS line; npm included |
| Git | Any recent version, for version control |
| MongoDB | Local MongoDB server (community) **or** a MongoDB Atlas cluster |
| Browser | Current Chrome, Edge, or Firefox (Safari for Phase 8 cross-browser check) |
| Editor | VS Code recommended |
| Optional | MongoDB Compass for inspecting local/Atlas data; Playwright browsers in Phase 8 |

No Python, Docker, Redis, or external cloud account is required for local development. On Windows, `bcrypt` usually installs a prebuilt binary; if native installation fails, Phase 1 decides whether to pin a compatible version or use the compatible `bcryptjs` implementation (same API; documented in Phase 1 summary).

## 3. Planned repository scripts

Each app owns its dependencies and lockfile; there is no root workspace requirement. Optional root orchestration may be added in Phase 1.

| Location | Command | Availability | Purpose |
| --- | --- | --- | --- |
| `server/` | `npm install` | Phase 1 | Install API dependencies |
| `server/` | `npm run dev` | Phase 1 | Start API with nodemon on `PORT` |
| `server/` | `npm start` | Phase 1 | Start API without watch mode |
| `server/` | `npm test` | Phase 1 | Unit + integration tests against the test DB |
| `server/` | `npm run seed:admin` | Phase 2 | Create the seeded Administrator if missing (idempotent) |
| `server/` | `npm run seed:demo` | Phase 8 | Populate fictitious demo data in a non-production DB |
| `client/` | `npm install` | Phase 1 | Install SPA dependencies |
| `client/` | `npm run dev` | Phase 1 | Start Vite dev server on `http://localhost:5173` |
| `client/` | `npm run build` | Phase 1 | Production build to `client/dist` |
| `client/` | `npm run preview` | Phase 1 | Preview the production build locally |
| `client/` | `npm test` | Phase 1 | Component tests |
| `client/` | `npm run lint` | Phase 1 | Lint client (server has a matching lint script) |
| `e2e/` or root | `npm run test:e2e` | Phase 8 | Playwright critical journeys |

## 4. Environment variables

### 4.1 Server (`server/.env`)

Copy `server/.env.example` to `server/.env` in Phase 1; never commit the real file.

| Variable | Example | Required | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | `development` | Yes | `development`, `production`, or `test`; switches error output, cookie `Secure`, and test safeguards |
| `PORT` | `5000` | Yes | API port for local development |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/jobconnect` | Yes | Atlas uses `mongodb+srv://user:pass@cluster/…/jobconnect`; encode special characters in the password. In `test`, the database name must end with `_test` |
| `JWT_SECRET` | 64+ hex characters from a CSPRNG | Yes | Never reuse a sample value; changing it invalidates sessions. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `1d` | No (default `1d`) | JWT and cookie lifetime |
| `UPLOAD_DIR` | `uploads/resumes` | No (default `uploads/resumes`) | Relative paths resolve from `server/`; production should use an absolute persistent-disk path |
| `MAX_RESUME_MB` | `5` | No (default `5`) | Must stay 5 for MVP behavior; exposed for tests/ops |
| `AUTH_RATE_LIMIT_MAX` | `20` | No (default `20`) | Auth requests per window per IP |
| `API_RATE_LIMIT_MAX` | `300` | No (default `300`) | General API requests per window per IP |
| `RATE_LIMIT_WINDOW_MINUTES` | `15` | No (default `15`) | Rate-limit window |
| `TRUST_PROXY` | `0` local / `1` behind one proxy | No (default `0`) | Set `1` on Render/Railway-style hosts so rate limiting sees the real client IP; leave `0` locally |
| `ADMIN_NAME` | `JobConnect Admin` | Seed only | Used by `npm run seed:admin` |
| `ADMIN_EMAIL` | `admin@jobconnect.local` | Seed only | Normalized lowercase; used by the seed script |
| `ADMIN_PASSWORD` | strong unique passphrase | Seed only | At least 12 characters with upper, lower, and a number; never commit or reuse |

Seed-only variables are not needed for normal API runtime after the Administrator exists; remove `ADMIN_PASSWORD` from long-lived runtime settings if the host supports one-off jobs.

```dotenv
# server/.env.example (placeholders only)
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/jobconnect
JWT_SECRET=replace-with-at-least-64-hex-random-characters
JWT_EXPIRES_IN=1d
UPLOAD_DIR=uploads/resumes
MAX_RESUME_MB=5
AUTH_RATE_LIMIT_MAX=20
API_RATE_LIMIT_MAX=300
RATE_LIMIT_WINDOW_MINUTES=15
TRUST_PROXY=0
ADMIN_NAME=JobConnect Admin
ADMIN_EMAIL=admin@jobconnect.local
ADMIN_PASSWORD=replace-with-a-strong-unique-password
```

### 4.2 Client (`client/.env`)

| Variable | Example | Required | Notes |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | `/api/v1` | No (default `/api/v1`) | Only public configuration belongs in `VITE_*`; no secrets. Same-origin relative URL is required for the supported topology |

### 4.3 Tests (`server/.env.test`)

- `NODE_ENV=test`; `MONGODB_URI` ends with `_test`; test-only `JWT_SECRET`; `UPLOAD_DIR` inside a temp test folder; high rate limits except dedicated rate-limit tests. `server/.env.test.example` is committed; the real file is gitignored.

## 5. Local development setup (planned)

1. **Get the code:** open `C:\Users\DEV\Desktop\Projects\Job-Portal` (or clone the repository once Phase 1 creates it).
2. **Database:** start local MongoDB (`mongodb://127.0.0.1:27017/jobconnect`) or create an Atlas cluster, database user, and network access entry.
3. **Server:**
   - `cd server`
   - `npm install`
   - `Copy-Item .env.example .env` and fill `JWT_SECRET`, `ADMIN_*`, and `MONGODB_URI`.
   - `npm run seed:admin` (Phase 2+)
   - `npm run dev` → API on `http://localhost:5000`, health at `http://localhost:5000/api/v1/health`.
4. **Client (second terminal):**
   - `cd client`
   - `npm install`
   - `npm run dev` → open `http://localhost:5173`.
5. **Verify the proxy:** requests to `http://localhost:5173/api/v1/health` are proxied by Vite to Express; cookies are first-party on `localhost:5173`.

In Phase 1 the documented flow will be verified from a clean install, and this section will be updated with the exact successful commands and any Windows-specific notes.

**Admin sign-in (Phase 2+):** use the `ADMIN_EMAIL` / `ADMIN_PASSWORD` values from `.env`; the seed script can be rerun safely and will not duplicate or overwrite an existing Administrator.

## 6. How same-origin development and production work

**Development:** Vite proxies `/api` to Express so the browser only talks to `http://localhost:5173` (planned `vite.config.js`):

```js
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
});
```

The Axios client uses `baseURL: '/api/v1'` and `withCredentials: true`. No CORS configuration is needed, and the auth cookie is set for `localhost` on port 5173.

**Production:** `npm run build` in `client/` produces `client/dist`. Express serves it with `express.static` and returns `index.html` for non-API `GET` routes (SPA fallback). API routes remain under `/api/v1`; unknown `/api` paths return JSON 404. Cookies are first-party on the deployed HTTPS domain with `Secure`.

## 7. Production build and deployment (executed in Phase 8)

**Supported topology:** one Node.js web service (Render Web Service, Railway service, or similar) that serves the SPA build and API, plus **MongoDB Atlas** and a **persistent disk** mounted for resume uploads. Vercel/Netlify-only static hosting with a separate API origin is not supported without revisiting [ADR-0002](adr/0002-http-only-cookie-jwt-sessions.md) and CSRF/CORS controls.

**Build and start commands (from repository root on the host)**

```bash
# Build (install both apps, build the SPA)
npm ci --prefix client && npm run build --prefix client && npm ci --prefix server

# Start (single process; ensure client/dist exists)
NODE_ENV=production npm start --prefix server
```

- The server resolves `client/dist` relative to its own location; keep the monorepo layout (`client/` and `server/` as siblings) on the host.
- If the platform injects `NODE_ENV=production`, do not duplicate it in start settings.

**Steps**

1. **MongoDB Atlas:** create a cluster and database user with `readWrite` on the project database; allow the host's outbound IPs; copy the SRV connection string including the database name into `MONGODB_URI`.
2. **Persistent disk:** attach a disk and mount it (for example `/var/data`); set `UPLOAD_DIR=/var/data/uploads/resumes`. **Without a persistent disk, uploaded resumes disappear on every deploy/restart.**
3. **Environment variables on the host:** `NODE_ENV=production`, `PORT` (use the platform-provided port), `MONGODB_URI`, `JWT_SECRET` (fresh production secret), `JWT_EXPIRES_IN`, `UPLOAD_DIR`, rate-limit values, `TRUST_PROXY=1`, and seed-only `ADMIN_*` values for the initial seed run.
4. **Deploy** the service over HTTPS; ensure the health check path is `/api/v1/health`.
5. **Seed the Administrator once** using a host shell/one-off job: `npm run seed:admin --prefix server`; then remove `ADMIN_PASSWORD` from the long-lived runtime environment if possible. (No demo seed on a public deployment unless you want sample data visible.)
6. **Smoke test:** open the site, inspect `/api/v1/health`, register a test Job Seeker, sign in, upload a PDF resume, restart/redeploy the service, and confirm the resume still downloads (persistent disk works). Check the auth cookie has `HttpOnly`, `Secure`, and `SameSite=Lax` in browser devtools.
7. **Verify SPA fallback and API 404:** refreshing `/jobs` returns the app; `/api/v1/does-not-exist` returns JSON 404 with no stack trace.

**Free-tier caveat:** some free hosting tiers provide ephemeral disks only. For the final demo, either use a plan/volume with persistent storage or clearly document that resumes must be re-uploaded after a restart. Record which option was used in the Phase 8 handover.

## 8. Health checks and troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Server exits at startup mentioning env | Missing/invalid variable (e.g., `MONGODB_URI`, short `JWT_SECRET`) | Fill `server/.env` from `.env.example`; use a 64+ hex secret |
| `/api/v1/health` returns 503 `SERVICE_UNAVAILABLE` | MongoDB not running or wrong URI | Start local MongoDB or fix `MONGODB_URI`; for Atlas check IP allowlist and credentials |
| Login appears successful but session is lost; API calls return 401 | Client calling API on a different origin/port without the Vite proxy; cookies blocked | Use relative `/api/v1` base URL and Vite proxy in dev; in production serve SPA and API from the same origin |
| 401 only after deploying behind a proxy | Cookie `Secure` mismatch or mixed HTTP/HTTPS | Ensure HTTPS and `NODE_ENV=production`; confirm `trust proxy` setting |
| Rate limits trigger for all users behind a proxy | `TRUST_PROXY=0` in production | Set `TRUST_PROXY=1` (one proxy) |
| Resume download 404 after restart/redeploy | `UPLOAD_DIR` missing or on ephemeral disk | Mount persistent disk and set absolute `UPLOAD_DIR`; re-upload demo resumes |
| `bcrypt` install error on Windows | Native build toolchain missing | Use a Node version with prebuilt binaries or the Phase 1-approved `bcryptjs` fallback |
| Upload rejected as invalid type for a real PDF | File is corrupt/encrypted/not a real PDF, or MIME mismatch | Re-export as PDF; server intentionally requires `%PDF-` signature, `.pdf`, and `application/pdf` |
| Atlas connection timeout | Network/IP allowlist or password characters | Add host IP to Atlas access list; URL-encode special characters in password |
| Admin seed exits with password error | Password below policy (12+ chars, mixed case and number) | Choose a stronger `ADMIN_PASSWORD` and rerun |
| `client/dist` not found in production | SPA not built or layout changed | Run the client build on the host before starting the server; keep sibling folder layout |
| Port already in use locally | Another process on 5000/5173 | Stop the other process or change the appropriate port; update proxy target if API port changes |

## 9. Backup and recovery

- **MongoDB Atlas:** enable scheduled backups/snapshots where the tier allows, or run `mongodump` before major demos/deployments and store the dump securely outside the repository.
- **Uploads:** copy the persistent `UPLOAD_DIR` to secure backup storage on the same schedule as the database. Database and uploads must be backed up together to keep Submitted Resume references valid.
- **Restore test:** in Phase 8, restore a dump into a test database and verify the app starts, counts look correct, and a Submitted Resume from a backed-up upload directory downloads. Record the commands actually used.
- Backups contain PII; never commit them, attach them to tickets, or share them publicly.

## 10. Git workflow and Windows notes

- Phase 1 initializes Git with `main` as the stable branch. Each phase uses a branch like `phase/1-foundation`; it is merged into `main` only after the exit gate, then tagged (`phase-1`, …, `v1.0.0`). Commit messages follow Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Commit `.env.example`, lockfiles, docs, and source. Never commit `.env`, `.env.test`, `server/uploads/`, `node_modules/`, `client/dist/`, coverage, Playwright reports, or editor/OS junk.
- On Windows PowerShell, use `Copy-Item` for file copies and set secrets through `.env` files rather than inline `VAR=value command` syntax. Scripts that differ by platform are documented in Phase 1.
- Before every commit: run lint, tests, and build for touched apps; check `git status` for secrets/uploads; update docs if contracts changed.

