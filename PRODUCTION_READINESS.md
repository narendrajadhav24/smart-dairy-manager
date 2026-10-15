# Production readiness checklist

This project is an implementation build; completing this checklist is not a security certification.

## Supabase and accounts
- [ ] Follow `SUPABASE_SETUP.md` and test the full request → approval → invitation → password setup → login flow.
- [ ] Create the Super Admin user manually in Supabase Auth and configure the exact email in backend `SUPER_ADMIN_EMAIL`.
- [ ] Verify the service-role key and database connection string exist only in backend environment secrets.
- [ ] Configure a custom SMTP provider for real customer invitations and test delivery/spam handling.
- [ ] Configure the real HTTPS frontend URL in `APP_URL`, `CORS_ORIGINS`, Supabase Site URL and allowed Redirect URLs.
- [ ] Decide and implement a supported migration path for any existing custom-JWT accounts before switching live users.

## Isolation and access control
- [ ] Test two owners with separate farmers, collections and payments.
- [ ] Attempt cross-owner read/update/delete operations and confirm they are denied.
- [ ] Confirm a suspended owner cannot use protected APIs.
- [ ] Confirm an expired subscription is denied and can be renewed by Super Admin.
- [ ] Confirm no public request can create or promote a Super Admin.

## Data reliability
- [ ] Back up the database before migration and before production releases.
- [ ] Test restoring a backup into a separate database/project.
- [ ] Verify existing farmers, collections, payments and farmer ownership after migration.
- [ ] Use test data to check collection calculations, history, payments and exports.

## Messaging and PWA
- [ ] Configure WhatsApp/SMS provider credentials and templates if automatic delivery is required.
- [ ] Test provider failures and ensure collection records still save.
- [ ] Test PWA install/update behavior over localhost or HTTPS. Offline collection and synchronization require a separate implementation.

## Deployment
- [ ] Use HTTPS, production environment secrets, least-privilege access and appropriate monitoring.
- [ ] Review Supabase plan limits and have a backup/restore plan suitable for financial records.
- [ ] Verify current privacy, retention, provider billing and operational requirements before onboarding real dairies.
