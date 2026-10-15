# Supabase + Super Admin Setup (Local Development)

This project now uses Supabase Auth for email/password authentication and Supabase PostgreSQL for app data. Owner sign-up is a **request only**. A new owner cannot sign in until the Super Admin approves the request and Supabase sends the account setup invitation.

## 1. Create the Supabase project
1. Sign in to Supabase and create a project. Save the database password securely.
2. Open **Project Settings → API** (or API Keys) and copy the Project URL and the public `anon` key / publishable key.
3. Copy the **service_role** key only into `backend/.env`. Never expose it in frontend files, GitHub, screenshots, or a `VITE_` variable.
4. Open **Project Settings → Database → Connect**. Copy a PostgreSQL connection string. Use the Session Pooler connection if your network cannot connect directly. Put it into `DATABASE_URL` in `backend/.env` and URL-encode special characters in the database password.

## 2. Configure email invitation links
1. In Supabase, open **Authentication → URL Configuration**.
2. For local testing, set Site URL to `http://localhost:5173`.
3. Add `http://localhost:5173/set-password` to the allowed Redirect URLs.
4. Supabase's default email sender is limited for production. Configure custom SMTP under Authentication email settings before sending invitations to real customers. Check spam/junk during local tests.

## 3. Create the Super Admin identity
1. In Supabase, open **Authentication → Users** and manually add/invite the email address you will use as the Super Admin. Confirm/verify that email in Supabase.
2. Put that exact email (lowercase is best) in `SUPER_ADMIN_EMAIL` in `backend/.env`.
3. Only this exact configured email receives the Super Admin role. Public registration cannot grant the admin role.
4. Do not register this admin email through the public Request Access form.

## 4. Configure environment files
Copy `backend/.env.example` to `backend/.env`, then fill in:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (backend only)
- `SUPER_ADMIN_EMAIL`
- `DATABASE_URL`
- `APP_URL=http://localhost:5173`

Copy root `.env.example` to root `.env`, then fill in:
- `VITE_API_URL=http://localhost:5000/api`
- `VITE_SUPABASE_URL` (same project URL)
- `VITE_SUPABASE_ANON_KEY` (public anon/publishable key only)

Never commit either `.env` file to source control. The root frontend key is public by design; service-role key is secret.

## 5. Start locally
Open two terminals in the project folder.

**Terminal A — backend**
```bash
cd backend
npm install
npm run dev
```
The backend runs on `http://localhost:5000`. At startup it runs additive SQL migrations against the Supabase PostgreSQL database. It does not drop existing tables.

**Terminal B — frontend**
```bash
npm install
npm run dev
```
Open `http://localhost:5173`.

Check `http://localhost:5000/api/health`. It should return a healthy response. The database migration must complete before testing registration.

## 6. Test the full approval flow
1. Open the app and choose **Request Access**. Submit a test dairy owner's name, dairy name, email, mobile and village.
2. Log in using the configured Super Admin email and password. Open `/admin` if not redirected there.
3. In **Registration Requests**, press **Approve**. Supabase should send an invite/account-setup email.
4. Open the newest email and click its link. During local testing, it should open `http://localhost:5173/set-password`. Set a password of at least 8 characters.
5. Return to Login and log in with the approved owner's email/password. The owner should see only their own dairy data.
6. Register a second test owner and repeat. Verify that the first owner cannot see the second owner's farmers, collections or payments.
7. In Super Admin → All Dairy Owners, test Suspend/Activate and subscription plan/expiry changes.

## Important production notes
- `localhost` is only for development. For a real client, deploy the frontend/backend and change `APP_URL`, `CORS_ORIGINS`, Supabase Site URL and Redirect URLs to your real HTTPS domain.
- Supabase Free is useful for development/pilot use but does not replace a backup plan. Export/backup the database and test restoration before using this for real financial records.
- Existing legacy accounts created by the previous custom-JWT version are not automatically linked to Supabase Auth. Before migrating existing real data, take a backup and plan an explicit user migration; do not delete the old database.
- The app uses a server-side PostgreSQL connection. Do not expose database passwords or service-role keys to the browser.
- SMS/WhatsApp sending still requires provider credentials and templates; those are separate from Supabase Auth.
