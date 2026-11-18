# Proposal management setup

The proposal workspace uses Supabase Auth and Postgres. The Free tier currently includes a Postgres project, Auth for up to 50,000 monthly active users, 500 MB of database storage, and 1 GB of file storage at $0/month. Free projects may pause after a week of inactivity and do not include automatic backups. Review [current Supabase pricing](https://supabase.com/pricing) before production use.

## Supabase setup

1. In Supabase, open **Project Settings → API Keys** and copy the Project URL and the **publishable** key (`sb_publishable_...`). The legacy anon key is also supported. Do not use or provide the `service_role`/secret key to this app.
2. In Netlify, add these as site environment variables, available to builds and functions:
   - `NEXT_PUBLIC_SUPABASE_URL` — the Project URL.
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — the publishable key (or use `NEXT_PUBLIC_SUPABASE_ANON_KEY` for the legacy anon key).
3. Apply migrations in order in **Supabase → SQL Editor**:
   - `supabase/migrations/202611170001_proposal_management.sql`
   - `supabase/migrations/202611180001_rls_public_access.sql`
   - `supabase/migrations/202611190001_test_payments.sql` (only when you are ready to set up the payment test environment)
4. Create your user in **Authentication → Users** if it does not exist. Then run the following SQL in the SQL Editor to give the exact user an administrator claim (replace the email only if needed):

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"redevella_admin": true}'::jsonb
   where lower(email) = lower('loocaslee8@gmail.com');
   ```

   `app_metadata` is server-managed. Do not put this flag in user-editable metadata. The user must sign out and sign back in after the claim is set so a fresh session token includes it.
5. Set the existing Resend variables as needed: `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `CONTACT_FROM_EMAIL`. `CONTACT_CONFIRMATION_FROM_EMAIL` is optional. Inquiry email and the client receipt continue to use Resend.
6. Set `NEXT_PUBLIC_SITE_URL` to the verified website origin for proposal email links.

No `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`, or `ADMIN_EMAILS` variable is needed. The app uses an authenticated admin session and database row-level security for private records. Public inquiry insertion and client proposal access are limited to specific database functions. Client pages and PDFs receive only proposal data and basic client display fields; internal project notes are excluded.

## Security and operations

- Admin authorization is checked in the server and enforced again by Postgres RLS using the trusted `app_metadata.redevella_admin` claim.
- Anonymous visitors cannot select or modify project/proposal tables. They can submit validated inquiries through `create_project_inquiry`, look up a proposal with its opaque token through `get_client_proposal`, and record one accept/decline response through `respond_to_client_proposal`.
- Proposal access tokens are high entropy; only SHA-256 token hashes are stored. Sent proposals are read-only to clients. Admin changes should be saved as a new version after sending.
- Inquiry storage requires the two public Supabase variables. If they are not configured, the endpoint retains the existing Resend behavior without storing a project record.
- The payment foundation uses Supabase Edge Functions, leaving Netlify and the inquiry/Resend flow unchanged. The functions use Supabase's injected server-only secret key; do not copy it to Netlify or the browser.
- No Stripe account or secrets are required for the website, inquiry flow, or proposal workflow. To enable test checkout later, first create a Stripe account and use only its test-mode secret key (`sk_test_...`). In **Supabase → Edge Functions → Secrets**, set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (the signing secret from a Stripe test-mode webhook endpoint), and `REDEVELLA_SITE_URL` (the exact HTTPS website origin). Never paste keys into chat, commit them, or add them to Netlify.
- Deploy `create-checkout` and `stripe-webhook` to the same Supabase project after reviewing this pull request. In the Stripe test-mode dashboard, configure a webhook destination at `https://<project-ref>.supabase.co/functions/v1/stripe-webhook` for `checkout.session.completed` and `checkout.session.expired`. Configure test mode only. The code rejects live-mode secret keys and events; it does not enable live payment collection.
- Before enabling test checkout, apply `202611190001_test_payments.sql`. It creates private payment/event records and a narrowly scoped RPC that returns payment status only for an accepted proposal link. No live payment is created by this migration.
- The client page displays test-mode payment status and offers a deposit only after acceptance; the remaining balance is available after the deposit is recorded as paid. Stripe webhook confirmation is the source of payment status, not the browser redirect.

## Validation after setup

After applying the existing proposal migrations and setting the Supabase public environment values, sign in at `/admin/login`, submit a test inquiry, confirm it appears in the private dashboard, create and approve a test proposal, and verify its client page and PDF from the generated link. Inquiry submission and Resend delivery remain independent from payment setup. For the payment test, apply the payment migration, deploy the two Edge Functions, configure test-only Stripe secrets and webhook events, accept a test proposal, complete checkout with Stripe's test card, then confirm the webhook-updated status before trying the balance. Never use a real card or a live Stripe key during this milestone.
