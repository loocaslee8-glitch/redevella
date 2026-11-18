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
- Stripe, live payments, and payment webhooks are not enabled in this milestone.

## Validation after setup

After applying the migrations and setting the environment, sign in at `/admin/login`, submit a test inquiry, confirm it appears in the private dashboard, create and approve a test proposal, and verify its client page and PDF from the generated link. Use a test client address you control and remove test records when finished. Do not send a proposal to a real client until it has been manually approved.
