# Expense Tracker — Phase 7 Technical Documentation Expansion

**Session date:** January 1, 2027 (America/Chicago)  
**Change type:** Documentation-only update; no source or database mutation.  
**Roadmap:** Phase 7 User Authentication **complete for local development since December 31, 2026**; production hardening remains open.  
**Design document:** [Expense Tracker: Design Document, v0.7](https://docs.google.com/document/d/1AsV34cpNBPqYe6GcnkYeC5FGjl090rECabWgvU4MB-k/edit)  
**Underlying implementation:** [Authentication source commit `f0b9b65`](https://github.com/KH2787/expense-tracker/commit/f0b9b65294760f5a987e9407379ba8c406e35697)

## Scope and source reconciliation

The Google Docs design document was read again and extended with substantial Phase 7 technical details aligned with `server/server.js`, `server/test/auth.test.cjs`, `server/sql/check_auth_schema.sql`, `server/.env.example`, `client/src/AuthForm.jsx`, `client/src/App.jsx`, and the [December 31, 2026 local acceptance review](./2026-12-31-phase7-acceptance.md). Earlier planning/history, including example bcrypt snippets, was preserved but distinguished from the committed implementation, which uses Argon2id. No Phase 8 scope was assigned.

### Architecture and significant code documented

- Routes: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`; frontend authentication and session restoration with `credentials: "include"`.
- Validation: username/email normalization; registration password length 15–128; limits for username/email; database unique-constraint conflict handling; safe public response fields.
- Password security: `argon2.argon2id` using `memoryCost: 19456`, `timeCost: 2`, and `parallelism: 1`; `argon2.verify`; no plaintext password storage.
- Database: parameterized `pool.query` values, binding the authenticated session user ID for financial reads and writes. Owner-scoped updates and deletes return 404 when a record does not belong to the requesting user.
- Recurring billing: PostgreSQL `BEGIN`, owner-scoped `SELECT ... FOR UPDATE`, insertion of matching expenses with owner ID, owner-scoped next-due-date updates, `COMMIT`/`ROLLBACK`.
- Budget storage: normalized `YYYY-MM-01` month and `ON CONFLICT (user_id, month)` upsert logic.

### Security mechanisms documented

- `express-session` with `connect-pg-simple` and PostgreSQL `sessions`; session regeneration on login, save, restore, and destruction on logout.
- `SESSION_SECRET` validated at startup (minimum 32 characters), with private local environment configuration rather than committed secrets.
- Session cookie `expense.sid`, `httpOnly: true`, `sameSite: "lax"`, `secure: false` for **localhost HTTP only**, 24-hour configured `maxAge`.
- Helmet security headers, `cors({ origin: "http://localhost:5173", credentials: true })`, and middleware denying state-changing methods when the Origin does not match the trusted local origin.
- Rate limits: 10 login attempts per 15 minutes, excluding successful attempts; 5 registration attempts per 15 minutes; 16 KB JSON request limit.
- `requireAuth` returns HTTP 401 if `req.session.userId` is absent; financial endpoints are user-scoped.

The documentation does **not** present the development cookie/origin configuration as production-ready. Deployment review remains required.

## Local troubleshooting history recorded

1. **PowerShell/psql:** `psql` unavailable on PATH; called `C:\Program Files\PostgreSQL\18\bin\psql.exe` with `&` to inspect the local `expense_tracker` schema.
2. **Missing schema audit file:** `server/sql/check_auth_schema.sql` was absent locally; fetched `origin/main` and restored the single read-only helper file.
3. **Windows npm install:** `npm ci` returned `EPERM`, `syscall unlink`, while replacing a native Argon2 file in `server/node_modules`; stop Node processes, remove only generated `node_modules`, then retry clean installation.
4. **Missing test script:** `npm test` returned `Missing script: "test"` and `Test-Path .\test\auth.test.cjs` returned False. Local branch was behind GitHub. Checked `git status` and `HEAD..origin/main`, preserved modified and untracked work in a stash, then fast-forward synchronized; old changes were not blindly reapplied.
5. **Development setup validation:** Developer then shared screenshot showing one backend grouped smoke test passing with 0 failures.
6. **Previous review-environment limitation:** An uploaded Windows `node_modules` tree was incompatible with a Linux Rolldown native binding; developer later reported a successful clean local frontend lint and production build.

## Testing and acceptance evidence

- **Automated mock-backed authentication smoke suite:** One grouped test passed, zero failures; synthetic users and mocked PostgreSQL/session storage, real application routes and Argon2 hashing.
- **Developer-reported full-stack scenarios:** **19/19 passed** — 6 authentication/session, 7 cross-account isolation, 6 final security/build checks. These involved live local React/Express/PostgreSQL and two test accounts.
- **Database developer confirmations:** `users` columns; `user_id` fields on all four financial tables; `(user_id, month)` budget uniqueness; Argon2id password hashes. Historical foreign-key coverage and prior unowned rows were not conclusively audited.
- **Evidence limitation:** The assistant independently reviewed committed code and documentation, but the live database/browser checks were executed and reported by the developer. No credentials, real financial records, or secret environment values were committed in this documentation update.

## Roadmap and follow-up

The project retains **Phase 7 — User Authentication: complete for local development, December 31, 2026**. Phase 6's existing financial features are preserved inside authenticated workflows. **No new phase number** is assigned by the current roadmap.

Open follow-up areas: inspect foreign-key constraints and legacy ownership migration; build repeatable real-PostgreSQL multi-user regression tests, including session expiry, rate-limit and malformed-input negative cases; and before deployment implement HTTPS, secure session cookies, trusted production origins, secret management, and session-store operational policies.

**Documentation record:** This dated note and the [living development/patch log](../development-patch-updates.md) capture the January 1 documentation reconciliation. The Google Doc is the detailed technical narrative; GitHub remains the source of application code.
