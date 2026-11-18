# Proposal management setup

The proposal workspace uses Supabase Auth and Postgres. The Free tier currently includes a Postgres project, Auth for up to 50,000 monthly active users, 500 MB of database storage, and 1 GB of file storage at $0/month. Free projects may pause after a week of inactivity and do not include automatic backups. Review the [current Supabase pricing](https://supabase.com/pricing) before production use.

## Required Supabase setup

1. Create a Supabase project on the Free plan if suitable.
2. Run supabase/migrations/202611170001_proposal_management.sql in the SQL editor.
3. Create the admin user in Supabase Auth, then set ADMIN_EMAILS to the exact allowlisted address or comma-separated addresses.
4. Set these server-side Netlify variables: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, ADMIN_EMAILS.
5. Keep the service role key server-only; never use a NEXT_PUBLIC_ prefix for it.
6. Configure Resend sender credentials as documented above. Inquiry email remains server-side.

## Current milestone boundaries

The schema and protected admin scaffolding are being introduced for review. Do not enable client delivery until proposal approval, immutable versioning, token hashing, acceptance event recording, and the PDF route have all passed review. Stripe is intentionally absent. No payment is taken in this milestone.

## Data protection

Projects and proposals have row-level security enabled with browser-role table access revoked. Application server routes use the service role only after allowlist checks, or after validating an opaque client link. Keep client proposal pages read-only and never expose service credentials to browser bundles.
