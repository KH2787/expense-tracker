# Expense Tracker Web Application

A full-stack personal finance application for recording, organizing, and analyzing expenses, with development work on budgets, income, recurring billing, and user accounts.

## Technology stack

- **Frontend:** React, Vite, JavaScript, HTML/CSS
- **Backend:** Node.js and Express REST API
- **Database:** PostgreSQL via the `pg` driver (connection configuration in `server/db.js`; local data is not stored in this repository)
- **Version control:** Git and GitHub

## Development status and roadmap

**Current development phase: Phase 7 — User Authentication (in progress).**

**Last repository review:** December 31, 2026. The most recent verified authentication work remains the locally documented user-account/database foundation and the committed read-only audit and safe environment template. Registration/login, secure session handling, and per-user authorization still require implementation or verification.

- **Prior phases:** Expense management, filtering, analytics, monthly budgets, recurring expenses, and income tracking are covered in the project design document and development notes.
- **Phase 6 closeout:** Local UI refinement and refresh checks were documented in November 2026.
- **Phase 7:** Local PostgreSQL user-account work and an account data response were documented in December 2026. Registration, login, password security, authenticated sessions, and per-user data authorization still require implementation/verification and source synchronization.

The code currently committed to GitHub may lag behind the locally documented development work. **Do not assume that a documented feature has been pushed or tested in this repository.**

## Development documentation

- [Development & Patch Updates — roadmap and chronological log](docs/development-patch-updates.md)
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

The root `.gitignore` excludes environment files but permits safe `.env.example` templates. This setup is not an authentication implementation and does not verify the local database.

## Phase 7 database verification helper

A read-only PostgreSQL schema audit is available at [`server/sql/check_auth_schema.sql`](server/sql/check_auth_schema.sql).

From the repository root, with your local PostgreSQL instance running:

```bash
psql -U postgres -d expense_tracker -f server/sql/check_auth_schema.sql
```

The audit checks the `users` table's schema, constraints, and the presence of `user_id` columns in financial tables. It does not alter data, and it has **not yet been run or verified against the local database** during the December 21 repository update. Review the output before applying migrations or claiming authentication is complete.

## Security note

Do not commit local `.env` files, database credentials, real user passwords, or account tokens. Authentication features should be reviewed and tested before they are marked complete.
