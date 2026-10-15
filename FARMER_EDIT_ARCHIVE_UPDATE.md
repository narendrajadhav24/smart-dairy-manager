# Farmer Edit, Archive, Restore and History

## What changed
- Farmer records can be edited by their own dairy owner (farmer number, name, mobile, village, receipt method).
- The backend stores old/new values in `farmer_change_history` for edits, archive and restore actions.
- Delete in the Active Farmers list now performs a soft archive (`is_active = false`). It does not delete the farmer row, milk collections or payments.
- Archived farmers are listed in a separate tab and can be edited and restored.
- Archived farmers are excluded from new collection/payment entry until restored. Existing records remain queryable and are included in historical totals/reports.
- All farmer routes are scoped to the authenticated owner's `owner_id`.

## Database
The existing additive migration adds `is_active`, `deleted_at`, `deleted_by`, and `farmer_change_history`. It does not drop tables or delete existing farmer/collection/payment records. Back up the database before applying migrations to a production database.

## Validation performed for this update
- `node --check` passed for changed backend route and migration files.
- TypeScript's JSX transpiler accepted the changed `src/App.jsx` and `src/pages/Farmers.jsx` syntax.
- A full Vite build and live database integration test could not be run in this environment because frontend npm dependencies were not installed and no live PostgreSQL/Supabase connection was available. Run `npm install` in both project root and `backend`, then test using `LOCAL_TESTING_CHECKLIST.md`.
