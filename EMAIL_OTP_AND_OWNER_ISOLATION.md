# Authentication and owner data isolation

This version replaces the earlier custom JWT/email-OTP registration flow with **Supabase Auth + Super Admin approval**. The old OTP helper file and database table may remain for backward compatibility, but the current login/registration flow does not use them.

## Current flow
1. A dairy owner submits **Request Access**.
2. The request is stored as `pending` in `registration_requests`; no app login is granted.
3. The configured Super Admin reviews and approves or rejects the request.
4. Approval invites the owner through Supabase Auth and creates an owner record linked to the Supabase Auth user ID.
5. The owner uses the email invitation link to set a password, then logs in.
6. Backend authentication validates the Supabase access token and checks account status and subscription expiry before owner APIs are allowed.
7. Farmer, milk collection and payment APIs remain scoped by the owner's database ID.

## Security notes
- The Super Admin email is configured only in `backend/.env` as `SUPER_ADMIN_EMAIL`.
- The Supabase service-role key and PostgreSQL connection string must never be placed in frontend environment variables.
- Test with two separate owners and try cross-owner read/update/delete requests before production.
- Existing accounts created by the former custom JWT implementation are not automatically linked to Supabase Auth. Back up existing data and plan migration before switching live accounts.

Follow `SUPABASE_SETUP.md` for all setup steps.
