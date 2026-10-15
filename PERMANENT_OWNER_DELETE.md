# Permanent Owner Deletion

The Super Admin's All Dairy Owners tab now has a **Permanently Delete** action.
It requires typing `DELETE` and removes the selected owner's Supabase Auth account,
farmers, milk collections, payments, and registration-request records associated
with that owner's email/mobile. The same email can then submit a new request.

Important:
- This is irreversible. Export/backup data first if it may be needed for legal,
  accounting, or customer-support purposes.
- The API is protected by the backend `requireSuperAdmin` middleware.
- Supabase Auth deletion requires `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env`.
- Do not expose service keys or `.env` files in the frontend or commit them to Git.
