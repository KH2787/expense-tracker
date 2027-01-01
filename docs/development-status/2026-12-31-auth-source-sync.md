# Expense Tracker — Phase 7 Authentication Source Review and Synchronization

**Session date (America/Chicago):** December 31, 2026  
**Roadmap milestone:** Phase 7 — User Authentication (source synchronized; end-to-end verification pending)  
**GitHub source commit:** [`f0b9b65`](https://github.com/KH2787/expense-tracker/commit/f0b9b65294760f5a987e9407379ba8c406e35697)

## Review scope and provenance

The developer supplied the latest local `expense-tracker.zip` working-copy archive. The archive contained an existing `.git` directory, build artifacts, `node_modules`, and a local `server/.env`; none of those were uploaded to GitHub. The reviewed application files were compared with the older GitHub source, preserving its newer documentation and root `.gitignore`.

**Eight source/configuration/test files** were committed to `main` as one atomic, fast-forward commit:

| Path | Purpose |
| --- | --- |
| `server/server.js` | Express registration/login/me/logout, session handling, rate limits, trusted-Origin policy, and owner-scoped financial APIs |
| `server/package.json` | Authentication/security dependencies and `npm test` script |
| `server/package-lock.json` | Locked backend dependency versions |
| `server/.env.example` | Sanitized PostgreSQL + required `SESSION_SECRET` configuration template |
| `server/test/auth.test.cjs` | Mocked-database authentication/authorization smoke checks |
| `client/src/AuthForm.jsx` | React sign-up/sign-in form |
| `client/src/App.jsx` | Session restoration, authenticated fetches, logout, and account-scoped app loading |
| `client/src/App.css` | Authentication and logout styling |

The uploaded local root `.gitignore`, `server/.env`, `.git`, `node_modules`, `dist`, and unchanged/whitespace-only source files were deliberately excluded.

## Authentication implementation observed

- **Password storage:** Argon2id hashing with explicit parameters; login uses Argon2 verification.
- **Session security:** `express-session` with `connect-pg-simple`, session regeneration after successful login, HTTP-only same-site cookies, and a required `SESSION_SECRET` of at least 32 characters.
- **API protection:** `requireAuth` middleware; trusted development-Origin check on state-changing requests; rate-limited registration and login.
- **User data ownership:** Expenses, income, recurring expenses, their due-processing operation, and budgets are queried/updated using `req.session.userId`; budget upsert expects a `(user_id, month)` uniqueness constraint.
- **Frontend flow:** Registration/login form, `/api/auth/me` session restoration, credentialed financial-data requests, and logout.

## Review fixes applied before committing

- Updated frontend account-data loading so authenticated fetches use a cancellable effect and do not trigger React hook lint errors.
- Added backend validation of the session signing secret at startup and safer handling of an empty registration request.
- Added input-length hints to the registration form.
- Exported the Express app for isolated API tests without binding the development port during test runs.
- Committed a synthetic-user smoke test and documented the required session secret in `.env.example`.

## Verification results

| Check | Result |
| --- | --- |
| Backend JavaScript syntax (`node --check`) | **Passed** |
| Frontend ESLint (`eslint .`) | **Passed** after review fixes |
| `npm test` (backend, Node test runner) | **Passed**: one grouped smoke test covering anonymous access, registration, Argon2id, duplicates, invalid credentials, session cookie, `/me`, owner-scoped access, logout, and trusted-Origin rejection |
| Source-file Git blob hashes | **Matched** the reviewed local files before GitHub branch update |
| GitHub source commit / fast-forward `main` | **Verified** |
| Full Vite production build on review machine | **Not completed**: uploaded Windows `node_modules` lacked the Linux native Rolldown binding; run clean `npm ci && npm run build` in the target environment |
| Live PostgreSQL schema/migrations | **Not verified**: no live database access; authentication smoke test used an isolated mock DB/session store |
| Browser-to-database end-to-end and cross-user access tests | **Pending** |

## Phase 7 remaining requirements before completion

1. Run [`server/sql/check_auth_schema.sql`](../../server/sql/check_auth_schema.sql) against the local `expense_tracker` PostgreSQL instance and verify the actual `users` table, constraints, and `user_id` ownership columns.
2. Check that the existing `budgets` table has a **unique constraint on `(user_id, month)`**, not only `month`. Review and migrate any pre-existing rows safely before applying constraints.
3. Confirm that the PostgreSQL session table can be created/accessed by `connect-pg-simple` and that all required privileges are present.
4. Generate a secret using a secure random source and put it **only in local `server/.env`**; never commit it.
5. Run a clean frontend install/build and test signup, login, logout, session persistence, duplicate accounts, and unauthorized access in the real browser.
6. Test two separate accounts with expenses, income, recurring items, and budgets to verify cross-user isolation on reads and writes.
7. Before deployment outside local development, configure HTTPS/secure session cookies, deployment-specific trusted origins, and production session settings.

**Roadmap decision:** Phase 7 source synchronization is completed; Phase 7 as a whole remains **in progress** until the live database and full-stack security tests pass.
