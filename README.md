# Smart Dairy Manager

React + Vite frontend, Node.js + Express API, and Supabase PostgreSQL/Auth for a multi-dairy milk collection system.

## Main features in this package
- Owner registration requests that require Super Admin approval.
- Supabase Auth email/password login; after approval, Supabase sends an invitation/account setup link.
- Separate Super Admin Panel for reviewing requests, activating/suspending dairy owners, and editing plan/expiry.
- Owner-scoped farmer, milk collection, and payment APIs.
- Farmer number unique within each dairy; searchable by farmer number, name, mobile, or village.
- Milk collection: quantity, FAT, degree, and rate required; SNF optional; amount = quantity × rate.
- Dashboard totals and quantity-weighted averages for FAT, SNF and degree. Blank SNF records are excluded from SNF average.
- Daily history, payments and reports already included in the frontend.
- PWA manifest/icon/service worker included. Offline data entry and sync are not included automatically.
- Startup migrations are additive and do not drop existing tables.

## Requirements
- Node.js 22.12+ recommended.
- npm.
- A Supabase project (for Auth and PostgreSQL). You do not need to buy a domain for local development.

## Configure Supabase first
Follow **`SUPABASE_SETUP.md`** step by step. It explains the project keys, database connection string, allowed invite redirect URL, Super Admin setup, and both `.env` files. Do not skip this configuration.

## Run on Windows (PowerShell)

### 1. Backend
Open Terminal A in the extracted project folder:

```powershell
cd backend
Copy-Item .env.example .env
```

Edit `backend/.env` and fill in your Supabase URL, anon key, service-role key, exact Super Admin email, and Supabase PostgreSQL `DATABASE_URL`. Then run:

```powershell
npm install
npm run dev
```

The backend should start on `http://localhost:5000`. On startup, it runs the SQL migrations against the Supabase database. Check `http://localhost:5000/api/health`.

### 2. Frontend
Open Terminal B in the project root (not in `backend`):

```powershell
Copy-Item .env.example .env
```

Edit root `.env`; set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the public project values and leave `VITE_API_URL=http://localhost:5000/api`. Then run:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`.

### 3. First-time end-to-end test
1. Manually create/confirm the Super Admin user in Supabase Authentication → Users, and use the same email in backend `.env` as `SUPER_ADMIN_EMAIL`.
2. In the app, choose **Request Access** and submit a test dairy owner.
3. Log in as Super Admin. If needed, navigate to `http://localhost:5173/admin`.
4. Approve the pending request. Supabase should send the owner an account setup invitation.
5. Open the latest invite link, set a password, then log in as that owner.
6. Test with a second owner and verify no farmer/collection/payment data crosses between dairies. Test suspend/reactivate and subscription expiry too.

## Security and production reminders
- `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL` belong only in `backend/.env`. Never put either in the frontend or any `VITE_` variable.
- Only the email exactly configured in `SUPER_ADMIN_EMAIL` can use the Super Admin API. Public registration cannot self-assign admin privileges.
- Supabase Auth handles passwords; this app does not store owner passwords in its own database.
- Legacy accounts created by the previous custom-JWT implementation are not automatically connected to Supabase Auth. Back up existing data and plan explicit account migration before moving live users.
- Supabase Free is appropriate for development/pilot testing, not a substitute for a tested backup/restore plan for real dairy financial records.
- Real customer invitations need a properly configured email SMTP provider. Check spam/junk during testing.
- For production, deploy the frontend and backend over HTTPS, then update `APP_URL`, `CORS_ORIGINS`, Supabase Site URL and allowed Redirect URLs to your real domain.
- SMS/WhatsApp receipt sending requires provider credentials and may incur charges. Current receipt flows do not prove automatic delivery.

See `SUPABASE_SETUP.md`, `LOCAL_TESTING_CHECKLIST.md`, and `PRODUCTION_READINESS.md` before real customer use.


## Farmer edit and archive behaviour

- Owners can edit farmer number, name, mobile, village, and receipt method. Changes are recorded in `farmer_change_history`.
- Archive uses a soft-delete (`farmers.is_active = FALSE`); it never deletes the farmer row or linked milk collection/payment rows.
- Archived farmers are shown under Farmers → Archived and can be restored. Old collections, payments, and reports remain available.
- New milk collections and payments are blocked for archived farmers until they are restored.
- The backend migration adds `is_active`, `deleted_at`, `deleted_by`, and the change-history table automatically when the backend starts. Back up the database before deploying schema migrations to a database containing important records.
