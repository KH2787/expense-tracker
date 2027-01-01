# Expense Tracker — Development & Patch Updates

This is the **living development and patch-history log** for the Expense Tracker project. Dated session records are kept in [development-status](./development-status/). The primary technical narrative and roadmap remain in the **Expense Tracker: Design Document, v0.7** (Google Docs).

> **Evidence convention:** "Local / documented" means reported in the development design document or prior sessions. "In GitHub" means verified from this repository's `main` branch. These are intentionally different. A documentation commit does **not** upload uncommitted local code or a PostgreSQL database.

## Roadmap and phase status

| Stage | Scope | Status |
| --- | --- | --- |
| Earlier stages | React/Vite frontend, Express API, PostgreSQL integration, expense CRUD, filters and analytics | Work described in the design document; this repository's current source reflects an earlier snapshot |
| **Phase 6** | Monthly budgets, category spending analytics, recurring expense/billing management, income tracking, transaction-action UI refinements | Locally documented; UI polish and refresh checks reported complete at Phase 6 closeout, November 24–26 |
| **Phase 7 — User Authentication** | User accounts, Argon2id registration/login, PostgreSQL-backed sessions, logout, and per-user financial authorization | **Locally complete — December 31, 2026 (developer-reported acceptance)**. 19/19 reported scenarios passed (6 authentication + 7 isolation + 6 final checks). Production hardening, formal FK/legacy-record audit, and broader automated integration coverage remain follow-up work. |
| After Phase 7 | Follow-on priorities | Not defined here; do not assign new phase numbers without agreeing on the roadmap |

### Phase 7 acceptance / completion checklist

**Milestone disposition: Complete for local development, as reported by the developer on December 31, 2026.** This assessment is based on user-executed live PostgreSQL/browser tests and previously verified GitHub source; the assistant did not access the user's local database or execute their manual test runs.

- [x] Build the `users` account model and confirm the required `id`, `username`, `email`, `password_hash`, and `created_at` columns (developer-inspected PostgreSQL output).
- [x] Create and execute the read-only `server/sql/check_auth_schema.sql` audit locally; developer confirmed `user_id` columns on all four financial tables.
- [x] Verify the composite unique constraint `(user_id, month)` for budgets (developer reported correct `psql` output).
- [x] Commit and source-review registration/login/logout/session routes, Argon2id hashing, owner-scoped financial APIs, React authentication UI, and backend test suite (`f0b9b65`).
- [x] Pass mocked backend smoke tests (`npm test`, screenshot with 1 pass / 0 fails).
- [x] Pass live registration, login, page-refresh session persistence, logout, and backend/frontend startup (6 developer-reported checks).
- [x] Pass cross-account isolation tests for expenses, income, recurring expenses, monthly budgets, unauthorized update/delete, and due-processing (7 developer-reported checks).
- [x] Pass invalid/duplicate credentials, unauthenticated HTTP 401, backend-restart session persistence, persisted Argon2id hashes, client lint/build, and cookie/origin verification (6 developer-reported checks).
- [ ] Formal audit of owner foreign-key constraints and any pre-Phase-7 legacy records; reconcile or migrate historic rows only if needed. No deletion or migration was performed in this closeout.
- [ ] Add repeatable real-PostgreSQL multi-account integration tests and negative-edge tests (rate limits, malformed requests, session expiry).
- [ ] Complete production-specific review before deployment: HTTPS, secure cookies, trusted origins, secrets, session-store permissions/retention, and other environment controls.

**Closure scope:** Local development functionality is complete; production deployment readiness is *not* implied. Full evidence and remaining work: [December 31 Phase 7 local acceptance review](./development-status/2026-12-31-phase7-acceptance.md).

## Chronological development / patch entries

### 2027-01-01 — Post-Phase 7 architectural refactor, tests, and reliability improvements (GitHub)

**Type:** Application source enhancement / frontend accessibility / backend validation / regression-test scaffolding / development configuration  
**Branch:** `main`; **3 rebased and pushed commits**, verified at `920a9042` (17 changed files: 10 added and 7 modified).  
**Roadmap classification:** Follow-up improvements after Phase 7 local acceptance, **not** a newly numbered phase. The December 31, 2026 local Phase 7 acceptance record remains historical; these newer changes require their own regression verification.

**Commit 1 — [`1650a94f` — refactor: optimize application architecture and improve accessibility](https://github.com/KH2787/expense-tracker/commit/1650a94f595ca575e7f91bc08c4eb1118c54a524)**

- Split dashboard presentation out of `client/src/App.jsx` into `components/DashboardSummary.jsx`, `components/BudgetSection.jsx`, and `components/CategorySection.jsx`. Introduced shared date/currency formatting in `client/src/utils/formatters.js`.
- Refined app and form state behavior (including mutation guards, async loading/error feedback), improved keyboard-visible focus and reduced-motion styling, and adjusted responsive layouts and dashboard summary cards.
- Added `server/utils/validation.js` for decimal amounts, date strings, record IDs, and bounded text; added `server/utils/recurringDates.js` for UTC calendar-safe weekly/monthly/yearly advancement, including end-of-month and leap-year clamping.
- **Integration note:** At this commit snapshot, `server/server.js` still defines its own equivalent validation helpers and recurring processing still advances dates inline; the new standalone utility modules are **not yet integrated** into those live backend paths. Do not mistake adding utilities for deploying their new behavior.

**Commit 2 — [`95729325` — test: add automated validation, scheduling and API protection tests](https://github.com/KH2787/expense-tracker/commit/957293253bdba2928533bc6caab82be407b652a5)**

- Added `server/test/validation.test.cjs`: data-boundary tests for money, text, leap-year/calendar dates, integer IDs, and allowed zero budgets.
- Added `server/test/recurringDates.test.cjs`: monthly/end-of-month, leap-day, weekly/yearly rollover, and unsupported-frequency checks for the new helper.
- Added `server/test/apiProtection.test.cjs`: an **opt-in** suite of anonymous-request/HTTP 401 checks across financial endpoints, anonymous `/api/auth/me`, and untrusted-origin denial. Its live-API tests are **skipped unless `RUN_API_TESTS=1`** and target `localhost:3000`. Because they include mutation-method requests, run these only with a **disposable** test database/server in case a regression unexpectedly permits a write.
- **Evidence limit:** Tests were committed, but no passing execution output for the complete *new* test suite was independently captured in this update. The previously documented one passing auth smoke-test group and 19/19 **developer-reported** local Phase 7 acceptance checks were from before these newer commits.

**Commit 3 — [`920a9042` — feat: enhance backend reliability and prepare production configuration](https://github.com/KH2787/expense-tracker/commit/920a90422fbd164c2048270710ba02890620b80a)**

- Added `client/src/services/api.js`, a common credentialed `apiFetch` and `authenticatedFetch` layer. Configurable `VITE_API_URL` supports a localhost development API base or same-origin hosting; the wrapper handles HTTP failures, network errors, and HTTP 401 session expiry.
- Added `client/.env.example` with a placeholder `VITE_API_URL`, and expanded `server/.env.example` with placeholders for `NODE_ENV`, `FRONTEND_ORIGIN`, `PORT`, proxy/cookie options, and database SSL settings.
- Updated `server/server.js` validation of financial text, amounts, dates, and IDs; set `Cache-Control: no-store` for authenticated financial routes to reduce risk of caching sensitive responses.
- **Production-readiness gap:** The expanded backend `.env.example` is **configuration scaffolding**, not evidence that all parameters are wired. The currently committed `server/server.js` still hard-codes `PORT = 3000`, the trusted origin `http://localhost:5173`, and `cookie.secure = false`/`sameSite = "lax"`; `server/db.js` still configures the Pool from `DB_*` fields without consuming `DATABASE_URL` or `DB_SSL`. These must be implemented and verified before hosted deployment.

**Git synchronization and outcome**

- Before pushing, local `main` was **ahead 3 / behind 2** relative to `origin/main`; `client/package-lock.json` also had an uncommitted change. Local new components/tests were already tracked in the three commits.
- The developer safeguarded the lockfile change in a local stash, ran `git rebase origin/main` successfully (preserving the previously pushed design/patch documentation), then pushed `main` successfully: `abdeaf1..920a904`. GitHub's remote `main` and diff were independently checked afterward.
- The earlier Phase 7 stash and temporary lockfile stash remain **local backups to review**. Neither stash nor ignored credentials/dependencies were included in this GitHub source push.

**Recommended next verification:** Run `npm.cmd test` in `server/`, then `npm.cmd run lint` and `npm.cmd run build` in `client/`; smoke-test registration, login/logout, session expiry, financial CRUD, and recurring schedules against a safe environment after the refactor. Check the new API-protection suite separately on a disposable test database. Resolve remaining helper integration and production configuration before deployment.

### 2027-01-01 — Expanded Phase 7 design-document technical record and documentation reconciliation

**Type:** Technical documentation / security explanation / debugging retrospective / test evidence and roadmap synchronization  
**Artifacts:** [Expense Tracker: Design Document, v0.7](https://docs.google.com/document/d/1AsV34cpNBPqYe6GcnkYeC5FGjl090rECabWgvU4MB-k/edit) and [this session's technical documentation record](./development-status/2027-01-01-phase7-documentation-expansion.md).

- Re-read the Google Docs design narrative against the committed authentication implementation and [December 31 Phase 7 acceptance results](./development-status/2026-12-31-phase7-acceptance.md). Expanded the document with an implementation-focused Phase 7 technical section, rather than replacing historical planning notes.
- **Backend implementation excerpts documented:** `/api/auth/register`, `/api/auth/login`, `/api/auth/me`, `/api/auth/logout`; validated registration fields and parameterized `pg` queries; Argon2id hash/verify; regenerated and saved sessions; and logout cookie invalidation.
- **Security configuration documented:** PostgreSQL `connect-pg-simple` sessions (`sessions` table); `expense.sid` HTTP-only and SameSite=Lax development cookie; required `SESSION_SECRET`; local `CORS` and trusted-Origin checks; Helmet; login and registration rate limits; and authorization middleware.
- **Ownership protections documented:** `WHERE user_id = $1` financial reads, owner-qualified updates/deletes, account-specific `ON CONFLICT (user_id, month)` budgets, and transaction-based recurring due-processing with `FOR UPDATE`.
- **React and environment documentation expanded:** `AuthForm.jsx`, credentialed `fetch`, `/api/auth/me` session restoration, logout flow, sanitized `server/.env.example`, and clean npm commands.
- **Troubleshooting retained:** `psql.exe` PowerShell PATH/call-operator handling; restoring missing schema-audit SQL from `origin/main`; Windows `npm ci` `EPERM unlink` on the Argon2 native binary; missing `npm test` script/test file from a stale local checkout; and safe Git stash/fast-forward synchronization. Also explained the earlier review-machine Vite/Rolldown native dependency limitation.
- **Test evidence incorporated:** one grouped automated smoke test passed with zero failures (synthetic users and mocked database/session store); developer-reported **19/19 live scenarios passed** (6 auth/session, 7 cross-account financial isolation, 6 final negative/security/build checks).
- **Roadmap unchanged:** Phase 6 previously closed locally; **Phase 7 remains complete for local development as of December 31, 2026**. No Phase 8 was invented. Real-PostgreSQL automated regression coverage, legacy ownership/FK audit, and production HTTPS/cookie/origin hardening remain open.
- **Evidence boundary:** The documentation expansion is verifiable in the Google Doc and this GitHub documentation commit. The developer performed the live tests locally; the assistant did not independently inspect that database or run those manual requests. **No application source code, local database, credentials, or migrations were modified by this documentation-only update.**

See [full January 1 documentation session record](./development-status/2027-01-01-phase7-documentation-expansion.md).

### 2026-12-31 — Phase 7 local acceptance and closure

**Type:** User-reported full-stack integration results and roadmap milestone decision  
**Decision:** **Phase 7 complete for local development**; production security/release work remains open.

- Earlier in the session, the developer confirmed `users` columns, budget uniqueness, and `user_id` across `expenses`, `income`, `recurring_expenses`, and `budgets`; resolved local Git synchronization and `npm ci` issues; and supplied a successful `npm test` screenshot (one grouped test, no failures).
- **Six live authentication checks passed:** Express starts, React starts, registration, login, session survives browser refresh, logout invalidates session.
- **Seven cross-account isolation checks passed:** separate expenses, income, recurring items, and budgets, plus unauthorized edit/delete rejection and recurring due-processing ownership.
- **Six final checks passed:** duplicate/invalid credential rejection, unauthenticated 401, session persists through Express restart, PostgreSQL password hashes, frontend lint/build, and session cookie/trusted-origin behavior.
- **Evidence caveat:** The above 19 manual check outcomes were reported by the developer; the assistant reviewed source and prior mock test but did not directly run tests against their local database or retain raw HTTP/SQL output for every case.
- **Not a production approval:** Database owner-FK/legacy migration audit and deployment HTTPS/secure-cookie/trusted-origin configuration remain open.

See [Phase 7 acceptance report](./development-status/2026-12-31-phase7-acceptance.md).

### 2026-12-31 — Phase 7 source synchronization and code review (GitHub)

**Type:** Authentication source implementation / security review / regression tests  
**Commit:** [`f0b9b65`](https://github.com/KH2787/expense-tracker/commit/f0b9b65294760f5a987e9407379ba8c406e35697)

- Imported and reviewed the user's actual local ZIP rather than implementing speculative code from the design document.
- Pushed **eight source/config/test files**: Express authenticated routes and owner-scoped financial queries, React login/register experience and styling, backend dependencies/lockfile, synthetic smoke tests, and safe `SESSION_SECRET` example.
- Applied targeted fixes to the uploaded code: React authenticated fetch effect and lint errors, missing-session-secret startup validation, empty registration request handling, input length hints, and testable Express app export.
- Verified `node --check`, client ESLint, and an isolated `npm test` case (synthetic users, mocked PostgreSQL and sessions). **GitHub blobs matched the reviewed source checksums**.
- The full frontend production build did not complete on the review machine because the Windows-supplied `node_modules` lacked the Linux Rolldown native binding; a clean install/build is still required.
- Local PostgreSQL schema, live password storage, session persistence, and full-stack cross-user ownership tests could not be verified. **Phase 7 remains in progress.**
- See the [full source review, test results and follow-up](./development-status/2026-12-31-auth-source-sync.md).

### 2026-12-31 — Year-end Phase 7 repository/design-document reconciliation (GitHub)

**Type:** Documentation and status review; **no new application functionality committed**  
**Reporting period:** Since December 22–23, 2026

- Reviewed the current GitHub `main` branch. The latest pre-review commit was `3c2cb05` from December 23; no subsequent authentication code or database migration commits were found.
- Reopened the Google Drive **Expense Tracker: Design Document v0.7**, updated December 23, which now describes the read-only PostgreSQL schema inspection script and safe backend environment template committed at the prior checkpoint.
- Confirmed that `server/server.js` still has no verified registration/login route, `client/src/App.jsx` has no verified authentication UI, and `server/package.json` has no password-hashing dependency.
- Carried forward the locally documented `users` table and December 18 account response as **previous progress**, not new December 31 implementation work.
- No live PostgreSQL output, local source diff, registration/login tests, or user-ownership verification were available. Retained all related roadmap items as **unverified**.
- Created the [December 31 year-end Phase 7 checkpoint](./development-status/2026-12-31.md) for the next development handoff.

**Roadmap impact:** Phase 6 remains a locally reported closeout; **Phase 7 — User Authentication** remains in progress. The next substantive milestone is local schema/code verification, followed by secure registration/login and per-user authorization.

### 2026-12-22 to 2026-12-23 — Phase 7 source-control and configuration checkpoint (GitHub)

**Type:** Repository maintenance, safe backend configuration, dated development log  
**Scope:** Documentation/configuration only — **no new authentication route, UI, SQL migration, or live test**

- Reviewed the repository and the Design Document v0.7. The newest previously recorded account milestone remains the December 18 account-data response; no newer local code/test evidence was available for inspection.
- Hardened root [`.gitignore`](../.gitignore) to exclude `.env.*` variants while allowing sanitized `.env.example` templates; previously it excluded only `.env`.
- Added [`server/.env.example`](../server/.env.example) with the environment variable names consumed by `server/db.js`. The password is intentionally empty and must be set only in local `server/.env`.
- Added the [December 23 overnight checkpoint](./development-status/2026-12-23.md) describing the source-sync gap and outstanding Phase 7 verification.
- Continued to track registration, password hashing, login/session handling, frontend integration, and user-specific financial record authorization as **not yet verified**.

**Roadmap:** Phase 6 closeout remains recorded; **Phase 7 — User Authentication** remains in progress. The Phase 7 SQL schema audit has not been executed in the developer's local PostgreSQL instance in this session.

### 2026-12-21 — Phase 7 authentication readiness and initial SQL audit file (GitHub)

**Type:** Development history / diagnostics / repository synchronization checkpoint  
**Scope:** Authentication schema verification preparation; no live database or runtime application changes

- Reviewed the repo's current Git history, Phase 7 notes, and Google Drive Design Document v0.7. No newer local application changes or December 21 tests were available for verification.
- Committed a **read-only** PostgreSQL verification helper: [`server/sql/check_auth_schema.sql`](../server/sql/check_auth_schema.sql).
- The script checks existence and metadata of the local `users` table, its columns and constraints, and presence of `user_id` in expenses, income, recurring expenses, and budgets.
- The audit SQL **has not been executed** against the local database in this session; actual schema validation remains pending.
- GitHub's existing backend/frontend remain an older snapshot: registration/login routes and frontend authentication screens have not been verified in this repository.
- Added the [December 21 dated activity report](./development-status/2026-12-21.md) while preserving Phase 7 as **in progress**.

**Next source commits:** After examining local files and actual PostgreSQL schema, commit verified authentication implementation and tests independently of these documentation/diagnostic commits.

### 2026-12-19 — Documentation synchronization (GitHub)

**Type:** Documentation / roadmap and patch log  
**Scope:** Phase 7 authentication progress, evidence, and outstanding verification

- Reconciled the Design Document v0.7's authentication section against the repository's existing Phase 6 and December 12 status reports.
- Recorded December 18's observed account response without publishing sample personal account identifiers.
- Confirmed that the repository's `server/server.js` does **not** yet contain registration/login routes and `client/src/App.jsx` does **not** yet contain authentication screens.
- Confirmed `server/package.json` in GitHub lists `cors`, `dotenv`, `express`, and `pg` but no password-hashing library.
- Created a Phase 7 evidence and handoff record; no application or database modifications made by this documentation update.

**Known sync gap:** Local authentication progress is documented, but local source changes and live PostgreSQL schema have not been made available for verification or pushed into GitHub.

### 2026-12-18 — User-account backend response observed (local / documented)

**Type:** Phase 7 backend/database checkpoint

- The design document records a successful backend JSON account response with public fields `id`, `username`, `email`, and `created_at`.
- The example response did **not** expose a password or password hash.
- This is evidence of an account data response **only**; it does **not** establish a functioning login, password hashing, or session security.
- The `users` table had been created locally; the requested `name` → `username` adjustment was reflected in the response shape. Final applied constraints remain to be checked.

### 2026-12-12 — Phase 7 authentication work recorded (GitHub)

**Type:** Development status documentation

- Recorded the user-table foundation, requested username field, SQL `$1` placeholder troubleshooting, and backend-integration planning.
- Documented missing registration/login implementation and pending GitHub synchronization.
- See [December 12 status](./development-status/2026-12-12.md).

### 2026-11-24 to 2026-11-26 — Phase 6 closeout (local / documented)

**Type:** UI refinement / regression checkpoint

- Standardized Edit, Delete, and Disable actions across expense, income, and recurring-expense records.
- Refined date and button alignment, rectangular button geometry, and light/dark themes.
- Reported that three tested operations retained behavior after refresh.
- These were locally reported checks, **not proof** that all corresponding code was pushed.
- See [November 24 status and closeout](./development-status/2026-11-24.md).

## Continuing engineering safeguards and future patch criteria

1. Review the developer's **actual local** `users` schema and `server/server.js`; do not apply the design document's example schema blindly.
2. Use parameterized PostgreSQL queries, e.g. `pool.query("SELECT id FROM users WHERE username = $1", [username])`. A bare `$1` in an ordinary `psql` statement is not automatically bound.
3. Treat this representative schema as a **design example, not an applied migration**:

   ```sql
   CREATE TABLE users (
       id SERIAL PRIMARY KEY,
       username VARCHAR(100) NOT NULL UNIQUE,
       email VARCHAR(255) NOT NULL UNIQUE,
       password_hash TEXT NOT NULL,
       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );
   ```

4. Store only a secure password hash; never return `password_hash` from the API, include passwords in Git commits, or commit `.env` credentials.
5. Make authenticated user identity server-verified. Scope **all** financial-data queries and mutations by owner and test cross-user isolation.
6. Run functional and security checks before marking login, authorization, or Phase 7 complete.

**Latest source-update record:** January 1, 2027 — post-Phase 7 refactor, additional tests, and reliability changes (`1650a94f`, `95729325`, `920a9042`; source pushed to `main`).  
**Last design-document reconciliation:** January 1, 2027 (Phase 7 technical implementation, security and troubleshooting).  
**Phase 7 local acceptance:** December 31, 2026 (developer-reported 19/19 scenarios, preceding the newer code changes).  
**Companion documentation:** [January 1, 2027 — Phase 7 technical documentation expansion](./development-status/2027-01-01-phase7-documentation-expansion.md).
