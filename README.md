# Expense Tracker Web Application

A full-stack personal finance application for recording, organizing, and analyzing expenses, with development work on budgets, income, recurring billing, and user accounts.

## Technology stack

- **Frontend:** React, Vite, JavaScript, HTML/CSS
- **Backend:** Node.js and Express REST API
- **Database:** PostgreSQL via the `pg` driver (connection configuration in `server/db.js`; local data is not stored in this repository)
- **Version control:** Git and GitHub

## Development status and roadmap

**Phase 7 — User Authentication: complete for local development (December 31, 2026; developer-reported tests).** No later phase has been assigned.

**Source synchronization:** On December 31, 2026, authentication changes from the developer's project ZIP were reviewed and pushed to `main` in commit [`f0b9b65`](https://github.com/KH2787/expense-tracker/commit/f0b9b65294760f5a987e9407379ba8c406e35697). The developer subsequently reported **19/19 passing live acceptance scenarios** covering auth, data isolation, and final checks. **Local milestone closed**; audit legacy data/FKs and harden deployment settings before production.

- **Prior phases:** Expense management, filtering, analytics, monthly budgets, recurring expenses, and income tracking are covered in the project design document and development notes.
- **Phase 6 closeout:** Local UI refinement and refresh checks were documented in November 2026.
- **Phase 7:** Auth routes, Argon2id hashing, PostgreSQL-backed sessions, React login/registration, and user-scoped financial APIs are present. Developer-reported local full-stack tests passed (including independent accounts and browser-to-database checks). **Production deployment remains unverified**, and legacy record migration/FK constraints need a separate audit.

The authentication source has been synchronized from the uploaded ZIP, but the **live local PostgreSQL database is not stored in GitHub**. The 19 successful local acceptance scenarios are **developer-reported**, not independently executed by the assistant. Do not infer production readiness or successful migration of all historical records.

## Development documentation

- [Development & Patch Updates — roadmap and chronological log](docs/development-patch-updates.md)
- [December 31, 2026 — Phase 7 local acceptance and completion review](docs/development-status/2026-12-31-phase7-acceptance.md)
- [December 31, 2026 — authentication source review and synchronization](docs/development-status/2026-12-31-auth-source-sync.md)
- [December 31, 2026 — Phase 7 year-end status and code-sync review](docs/development-status/2026-12-31.md)
- [December 22–23, 2026 — Phase 7 repository and configuration checkpoint](docs/development-status/2026-12-23.md)
- [December 21, 2026 — Phase 7 authentication readiness](docs/development-status/2026-12-21.md)
- [December 19, 2026 — Phase 7 authentication checkpoint](docs/development-status/2026-12-19.md)
- [December 12, 2026 — initial authentication progress](docs/development-status/2026-12-12.md)
- [November 24, 2026 — Phase 6 development status and closeout](docs/development-status/2026-11-24.md)

The detailed **Expense Tracker: Design Document v0.7** is maintained separately in Google Docs.

## Repository layout

- `client/` — React application
- `server/` — Express API and PostgreSQL connection configuration
- `docs/` — dated development status and patch-history documentation

## Backend environment configuration

A sanitized example is provided in [`server/.env.example`](server/.env.example). The backend's `server/db.js` reads `DB_USER`, `DB_HOST`, `DB_NAME`, `DB_PASSWORD`, and `DB_PORT`.

For local development, copy `server/.env.example` to `server/.env` and enter the PostgreSQL password **only in that local file**. Run backend commands from the `server/` directory, where `dotenv` can read the file. Do not commit local `.env` or other `.env.*` secrets.

The root `.gitignore` excludes environment files but permits safe `.env.example` templates. **`SESSION_SECRET` is required** (at least 32 characters); generate it using a secure random source and store it only in the local `server/.env`. For local development, the server expects the React origin `http://localhost:5173`. Production deployment requires HTTPS, secure cookies, and updated trusted-origin configuration.

## Development checks

With dependencies installed in the relevant folder:

```bash
cd server
npm ci
npm test
npm run dev
```

In a separate terminal for the frontend:

```bash
cd client
npm ci
npm run lint
npm run build
npm run dev
```

`npm test` runs **mocked-database auth smoke tests**, not live PostgreSQL integration tests. The source-review machine could run the backend smoke test and frontend lint, but the Vite build did not complete using the uploaded Windows `node_modules` because the Linux native Rolldown binding was absent. A clean `npm ci` and build in the target environment are required.

## Phase 7 database verification helper

A read-only PostgreSQL schema audit is available at [`server/sql/check_auth_schema.sql`](server/sql/check_auth_schema.sql).

From the repository root, with your local PostgreSQL instance running:

```bash
psql -U postgres -d expense_tracker -f server/sql/check_auth_schema.sql
```

The audit checks the `users` table's schema, constraints, and the presence of `user_id` columns in financial tables. It does not alter data, and it has **not yet been run or verified against the local database** during the December 21 repository update. Review the output before applying migrations or claiming authentication is complete.

## Security note

Do not commit local `.env` files, database credentials, real user passwords, or account tokens. Authentication features should be reviewed and tested before they are marked complete.
