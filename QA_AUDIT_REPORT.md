# Dairy Collection QA Audit — 09 Oct 2026

## Changes applied

1. **Session handling:** API authentication token is now stored in `sessionStorage`, so a new browser session must log in again. Reloading the app in the same tab keeps the active session. Protected pages now require a server-validated owner, not merely a token string. If `/auth/me` validation fails, the app clears the session and returns to login instead of leaving a cached dashboard visible.
2. **Collect Milk navigation:** Select Farmer now navigates to the route that is actually registered (`/milk/:farmerId`). The old `/collect-milk/:farmerId` URL is also supported as an alias.
3. **Add Farmer navigation:** The canonical `/farmers/add` route is used by Select Farmer; `/add-farmer` is retained as a compatibility alias.
4. **Farmer list safety:** Search handles missing name/mobile fields without throwing. Today's collection matching uses the local calendar date and API field names.
5. Existing receipt/history/date fixes from the preceding bug-fix ZIP are retained.

## Verification performed

- Inspected route definitions and links; fixed the Select Farmer route mismatch.
- Checked backend JavaScript files with `node --check`; all passed.
- Reviewed JSX changes manually for route and session wiring.

## Verification not completed

- A full Vite production build could not be run in this environment because Vite/dependencies were not installed, and package download/cache access was unavailable.
- No live PostgreSQL database or real owner credentials were available here, so end-to-end browser tests (OTP, login, database writes, owner isolation, payment ledger, and WhatsApp links) were not performed.

## Before real-user launch

Install dependencies in the project folder (`npm install` and `cd backend && npm install`), run the frontend build (`npm run build`), then test with a non-production owner account. Keep the existing `backend/.env` and PostgreSQL database unchanged. Do not expose `.env` or JWT/email secrets. Configure a real email provider before relying on OTP delivery. This archive is a targeted bug-fix build, not a certified production release.

## Follow-up fixes: date normalization and per-owner farmer uniqueness

- Added `src/utils/dateUtils.js` to normalize PostgreSQL date-only values and ISO timestamp values consistently using the browser's local calendar date. Dashboard, Daily History, Farmer Details, Select Farmer, Milk Collection, and Payment now use the shared helper where relevant.
- Fixed payment date defaults to use the local date rather than `toISOString()` (UTC), which can choose the previous/next calendar day around local midnight.
- Added a safe migration that removes only an old `farmers.mobile`-only UNIQUE table constraint (if present), then creates a unique `(owner_id, mobile)` index. This permits Owner A and Owner B to register the same mobile number independently while still preventing duplicates inside one owner's dairy.
- Existing farmer, collection, and payment rows are not deleted. If duplicate mobile numbers already exist within the same owner, the new index creation will fail instead of silently merging/deleting data; review those duplicates before proceeding.
- Validation performed: Node syntax checks on changed backend JavaScript passed. Full browser/database integration tests require running this project against a backed-up test database; they have not been represented as completed here.

## Supabase + Super Admin workflow update — 14 Oct 2026

- Replaced the active public registration/login API with a registration-request flow that requires Super Admin approval.
- Added Supabase Auth password login, server-side Supabase token validation, owner-account linking by Supabase Auth UUID, and account/subscription access checks.
- Added Super Admin APIs and UI for request review, approve/reject, owner activation/suspension, and subscription plan/expiry.
- Added the `/set-password` invite-link page and `SUPABASE_SETUP.md` with environment, redirect URL, and local-run instructions.
- Backend JavaScript syntax checks and ZIP integrity checks passed in this environment.
- Full Vite build and live Supabase/database/email invitation testing remain unverified here because package download access and project credentials were not available. Complete the documented local checklist before using real customer data.
