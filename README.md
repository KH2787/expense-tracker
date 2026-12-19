# Expense Tracker Web Application

A full-stack personal finance application for recording, organizing, and analyzing expenses, with development work on budgets, income, recurring billing, and user accounts.

## Technology stack

- **Frontend:** React, Vite, JavaScript, HTML/CSS
- **Backend:** Node.js and Express REST API
- **Database:** PostgreSQL via the `pg` driver (connection configuration in `server/db.js`; local data is not stored in this repository)
- **Version control:** Git and GitHub

## Development status and roadmap

**Current development phase: Phase 7 — User Authentication (in progress).**

- **Prior phases:** Expense management, filtering, analytics, monthly budgets, recurring expenses, and income tracking are covered in the project design document and development notes.
- **Phase 6 closeout:** Local UI refinement and refresh checks were documented in November 2026.
- **Phase 7:** Local PostgreSQL user-account work and an account data response were documented in December 2026. Registration, login, password security, authenticated sessions, and per-user data authorization still require implementation/verification and source synchronization.

The code currently committed to GitHub may lag behind the locally documented development work. **Do not assume that a documented feature has been pushed or tested in this repository.**

## Development documentation

- [Development & Patch Updates — roadmap and chronological log](docs/development-patch-updates.md)
- [December 19, 2026 — Phase 7 authentication checkpoint](docs/development-status/2026-12-19.md)
- [December 12, 2026 — initial authentication progress](docs/development-status/2026-12-12.md)
- [November 24, 2026 — Phase 6 development status and closeout](docs/development-status/2026-11-24.md)

The detailed **Expense Tracker: Design Document v0.7** is maintained separately in Google Docs.

## Repository layout

- `client/` — React application
- `server/` — Express API and PostgreSQL connection configuration
- `docs/` — dated development status and patch-history documentation

## Security note

Do not commit local `.env` files, database credentials, real user passwords, or account tokens. Authentication features should be reviewed and tested before they are marked complete.
