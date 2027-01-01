# Expense Tracker — Phase 7 Local Development Acceptance and Closeout

**Date:** December 31, 2026 (America/Chicago)  
**Milestone:** Phase 7 — User Authentication  
**Disposition:** **Complete for local development**; *not a production security approval*  
**Source commit:** [`f0b9b65`](https://github.com/KH2787/expense-tracker/commit/f0b9b65294760f5a987e9407379ba8c406e35697)

## Basis of acceptance

The developer completed browser-and-PostgreSQL testing after the authentication source was pushed to GitHub. The assistant reviewed the committed server/client code and the reported test outcomes, but **did not remotely operate the developer's database or browser**. All live-test results below are *developer-reported*, not independently reproduced here.

The developer also confirmed: required `users` columns present, all four financial tables have `user_id`, and `budgets` has a composite unique `(user_id, month)` constraint. They restored the SQL audit script, synchronized their local Git working tree, resolved the Windows `argon2` dependency install lock, and provided a successful `npm test` screenshot (one grouped smoke test, 0 failures). The full local PostgreSQL FK/migration audit output was not retained.

## Reported full-stack results: 19 of 19 passing

### Authentication and session behavior — 6/6
1. Express backend starts on port 3000.
2. React frontend starts on port 5173.
3. Account registration creates a new account.
4. Correct credentials log in and show the dashboard.
5. Browser refresh preserves authentication.
6. Logout invalidates authentication.

### Cross-account financial isolation — 7/7
1. Account B cannot read Account A's expenses.
2. Account B cannot read Account A's income.
3. Account B cannot read Account A's recurring expenses.
4. Each account maintains its own monthly budget.
5. Account B cannot modify Account A's records.
6. Account B cannot delete Account A's records.
7. Recurring payment due-processing is account-scoped.

### Final local security and integration checks — 6/6
1. Invalid credentials and duplicate accounts are rejected.
2. Logged-out financial API requests receive HTTP 401.
3. Authentication survives an Express backend restart.
4. Stored PostgreSQL password hashes were verified as Argon2id.
5. Frontend lint and production build succeed.
6. Session cookie and trusted-origin checks behave as configured for local HTTP development.

## Code and evidence references

- `server/server.js`: `argon2.hash` / `argon2.verify`, `express-session` with `connect-pg-simple`, login/logout endpoints, origin validation, `requireAuth`, and `req.session.userId` conditions.
- `client/src/AuthForm.jsx` and `client/src/App.jsx`: registration/sign-in form, `credentials: "include"`, session restoration, logout.
- `server/test/auth.test.cjs`: isolated automated smoke test using synthetic accounts and a mocked DB/session store; **not a real database integration suite**.
- [Authentication source synchronization review](./2026-12-31-auth-source-sync.md) describes the preceding code commit and source-review limits.

## Remaining work outside the local functional milestone

- Audit actual owner foreign-key constraints and any pre-Phase-7 unowned historical rows. If there is legacy data, assess and migrate it separately with a backup; do not assume the reported feature tests prove every preexisting row was migrated.
- Expand repeatable real-PostgreSQL automated integration coverage and session-expiry, rate-limit, malformed-input, and broader denial-path cases.
- Before public deployment: configure HTTPS, `cookie.secure: true`, production trusted origins, proxy/session settings as applicable, secret management, and session table permissions/retention.
- Do not assign a subsequent numbered phase until the roadmap explicitly defines its scope.

## Decision

**Phase 7 — User Authentication: complete for local development as of December 31, 2026, based on the developer's reported acceptance test results.** Production readiness and historical data/constraint audits remain separate, explicitly open follow-up requirements.
