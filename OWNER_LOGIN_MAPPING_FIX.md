# Owner Login Mapping Fix

This update adjusts `backend/src/routes/auth.js` and `backend/src/middleware.js`.

- Owner access is resolved using the exact authenticated email.
- A stale Supabase user ID may be repaired only for an active owner with the same verified login email.
- It refuses to attach a Supabase identity already linked to a different owner.
- The service-role key remains server-only.

## Apply safely
1. Back up the current project and database first.
2. Extract this ZIP into a new folder.
3. Copy `backend/src/routes/auth.js` and `backend/src/middleware.js` into the same paths in your working project.
4. Keep your existing `.env` unchanged and private.
5. Restart backend (`Ctrl+C`, then `npm run dev` from `backend`).
6. Sign out, sign in again as the approved owner, and test `/api/auth/me` and Add Farmer.
7. Do not test with real customer data until this passes.

This is a code-level fix; it has not been tested against your live Supabase project/database.
