# Local testing checklist before deployment

Run these checks on localhost with test accounts and test data only. First complete `SUPABASE_SETUP.md`, start the backend and frontend, and make sure the backend health route works.

## Registration and Super Admin

- [ ] Submit a new owner Request Access form; verify it appears as Pending in `/admin`.
- [ ] Confirm the owner cannot log in before approval.
- [ ] Approve the request and verify Supabase sends the account setup email.
- [ ] Open the invite link at `/set-password`, set a password, and log in.
- [ ] Reject a separate request and confirm it cannot log in.
- [ ] Suspend an approved owner and verify protected APIs are denied; reactivate and verify access returns.
- [ ] Set a subscription expiry in the past and confirm the owner is blocked; update the expiry and confirm access returns.
- [ ] Confirm only the configured `SUPER_ADMIN_EMAIL` can access `/admin` and admin APIs.

## Farmer management

- [ ] Add a farmer with a numeric farmer number (e.g. `101`).
- [ ] Add another farmer with a different number.
- [ ] Try adding a duplicate farmer number in the same dairy; the API should reject it.
- [ ] Verify that the same farmer number can exist in a different dairy account.
- [ ] Search by exact farmer number in the Farmers page.
- [ ] Search by exact farmer number in Collect Milk; the intended farmer should appear.
- [ ] Confirm search still works by name, mobile, and village.

## Milk collection

- [ ] Save a collection with quantity, FAT, Degree, and rate, leaving SNF blank; it should save.
- [ ] Try saving without Degree; the frontend and backend should reject it.
- [ ] Try saving with zero/negative quantity, FAT, Degree, or rate; it should reject it.
- [ ] Enter SNF and confirm it saves; enter invalid SNF and confirm it is rejected.
- [ ] Confirm amount = quantity × rate.
- [ ] Confirm one Morning and one Evening collection per farmer/date; duplicates should be rejected and existing records can be edited.

## Dashboard and receipts

- [ ] Confirm today's total milk and amount match collection records.
- [ ] Verify average FAT and Degree using a quantity-weighted calculation.
- [ ] Verify average SNF excludes records where SNF is blank.
- [ ] Confirm the receipt includes dairy name, farmer name/number, date, session, quantity, FAT, SNF, Degree, rate, and amount.
- [ ] Confirm a blank SNF appears as `Not Entered` and does not block the receipt.
- [ ] WhatsApp/SMS composer opens; manually tap Send in the messaging app. This is not proof of provider delivery.

## Owner isolation and recovery

- [ ] Create two separate owner accounts with separate dairy names.
- [ ] Add farmers and collections under both accounts.
- [ ] Verify each account sees only its own records.
- [ ] Attempt cross-owner read/update/delete requests using another account's record ID; expect 404/denial.
- [ ] Back up the local PostgreSQL database and restore it into a separate test database.
- [ ] Do not test migrations against the only copy of real data.

## PWA

- [ ] Run a production build and serve it on localhost or HTTPS.
- [ ] Confirm the manifest and icon load.
- [ ] Install from a supported browser and confirm app launches.
- [ ] Confirm the service worker does not cache `/api/` responses.
- [ ] Test an update after changing the service worker cache version and rebuilding.

Passing this checklist is a local verification step, not a formal security certification. Before real customers use the app, also verify production HTTPS, database backups, secrets, CORS, email invitation delivery, monitoring, provider terms, and cloud deployment behavior.
