# Proposal management and payment setup

This guide covers Redevella's Supabase-backed inquiry/proposal workspace and the optional Stripe test-payment setup. The website stays on Netlify; Supabase stores private project/proposal/payment records and runs the payment Edge Functions.

## What is ready today

The code supports a test-mode payment flow after the setup in this guide is complete:

1. An inquiry is saved as a private Supabase project while the existing Resend notification and customer email continue to run.
2. You review the inquiry, edit the proposal, and manually approve and send it.
3. The client reviews the private proposal webpage/PDF and accepts it.
4. The accepted proposal page offers a test-mode card checkout for the configured deposit. The amount is calculated from the proposal's saved total and deposit percentage, not from a value sent by the browser.
5. After Stripe sends a valid signed webhook, Supabase records the payment as paid. The client can then open the remaining balance checkout. A browser redirect by itself never marks a payment as paid.

This is not ready to collect real money. The payment migration has been applied to the Redevella Supabase project, and a Stripe test-mode webhook destination has been created. The checkout and webhook functions still need to be deployed and their secrets configured, and the Stripe/Supabase payment flow has not yet been end-to-end tested. Checkout accepts Stripe test keys only (`rk_test_` restricted keys are preferred; `sk_test_` keys also work), and the webhook rejects live-mode events. Do not replace these with live keys.

The payment foundation currently records test payment status in Supabase and shows it on the client proposal page. It does not yet send payment-confirmation or receipt emails, show payment history in the admin dashboard, create invoices, or handle refunds/disputes. Those are follow-up features before a live payment launch.

## Existing Supabase and Netlify setup

The inquiry/proposal system uses Supabase Auth, Postgres, row-level security, and narrowly scoped database functions. The current public Supabase URL and publishable key belong in Netlify:

- `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — the `sb_publishable_...` key. The legacy anon key variable is also supported.
- `NEXT_PUBLIC_SITE_URL` — the canonical Redevella site origin used for links, if configured.

Keep the existing Resend variables server-side in Netlify: `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`, and optional `CONTACT_CONFIRMATION_FROM_EMAIL`. The payment work does not replace or change the inquiry/Resend flow.

Do not add a Supabase service-role/secret key or any Stripe secret to Netlify. Supabase Edge Functions receive Supabase's server-only key from the platform environment; this code reads the default `SUPABASE_SECRET_KEYS` entry (or the legacy injected `SUPABASE_SERVICE_ROLE_KEY`) inside the Edge Function only. [Supabase explains the injected keys and secret handling here](https://supabase.com/docs/guides/functions/secrets).

If setting up the project from scratch, configure the public variables above and apply the existing migrations in order in **Supabase → SQL Editor**:

1. [`202611170001_proposal_management.sql`](../supabase/migrations/202611170001_proposal_management.sql)
2. [`202611180001_rls_public_access.sql`](../supabase/migrations/202611180001_rls_public_access.sql)

The user `loocaslee8@gmail.com` also needs the trusted admin claim. In **Supabase → Authentication → Users**, confirm the user exists. Then run this SQL in the SQL Editor and sign out/in so Supabase issues a fresh admin session:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"redevella_admin": true}'::jsonb
where lower(email) = lower('loocaslee8@gmail.com');
```

Admin authorization is checked in the app and by Postgres row-level security. Do not set the admin flag in editable user metadata.

## Enable Stripe test payments

You can leave payments unconfigured and continue using inquiries and proposals. To test checkout, complete these steps in order. Test-mode transactions simulate payment behavior and do not transfer real funds. [Stripe's test guidance](https://docs.stripe.com/testing) says to use test API keys and test card details only.

### 1. Apply the payment database migration

In **Supabase → SQL Editor**, create a new query. Copy the complete contents of [`202611190001_test_payments.sql`](../supabase/migrations/202611190001_test_payments.sql) from this repository, run it, and confirm the query succeeds. This creates private payment records, webhook event records, and a narrowly scoped function that exposes only payment status for an accepted proposal link. It does not create a payment or contact Stripe.

Do not run this migration before the two proposal migrations above. Do not create tables or policies by hand.

### 2. Create or select a Stripe test environment and restricted key

Use the `Redevella sandbox` test environment in the Stripe account picker. In its **Developers / API keys** area, create a **restricted test key** with only **Checkout Sessions: Write** permission. Save the key beginning `rk_test_` directly in a password manager; do not paste it into chat, commit it, or add it to Netlify. The code also permits a test secret key beginning `sk_test_`, but the restricted key is preferred because it limits what the checkout function can do. Stripe test and live keys access separate data; [Stripe documents the key types and modes](https://docs.stripe.com/keys).

If you do not have a Stripe account, account creation is needed before these test checkout steps. No paid purchase is needed for the code or test setup described here. You do not need to activate live payments or enter live payment details for this milestone.

### 3. Create the test webhook destination

In the same Stripe test environment, open **Workbench → Webhooks** and create an event destination:

1. Choose **Your account** and the **Snapshot** payload format. The Redevella handler expects snapshot events with `data.object`.
2. Select `checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_succeeded`, and `checkout.session.async_payment_failed`.
3. Choose **Webhook endpoint** as the destination.
4. Use this URL, replacing `<project-ref>` with the project reference from the Supabase URL (`https://<project-ref>.supabase.co`):

   ```text
   https://<project-ref>.supabase.co/functions/v1/stripe-webhook
   ```

5. Save the endpoint and reveal its signing secret beginning `whsec_`. This secret is different from the Stripe API key. Keep it private. Stripe requires a publicly reachable HTTPS endpoint and uses the endpoint's signing secret to authenticate webhook requests; see [Stripe's webhook setup guide](https://docs.stripe.com/webhooks).

Do not use a live-mode webhook endpoint or its signing secret.

### 4. Save the Edge Function secrets in Supabase

In the Supabase project, open **Edge Functions → Secrets** and add these three values:

| Name | Value |
| --- | --- |
| `STRIPE_SECRET_KEY` | The Stripe **restricted test** key beginning `rk_test_` (Checkout Sessions: Write only) |
| `STRIPE_WEBHOOK_SECRET` | The signing secret for the Stripe **test** webhook endpoint, beginning `whsec_` |
| `REDEVELLA_SITE_URL` | The canonical HTTPS website origin, for example `https://redevella.netlify.app` (no trailing slash) |

Use the exact site origin that clients should return to after checkout. If Redevella uses a verified custom domain, use that origin instead. Never add these values to `NEXT_PUBLIC_` variables or Netlify. Supabase reserves the `SUPABASE_` prefix for its own injected values.

### 5. Deploy the two functions from this repository

Deploy the repository versions of both functions so the deployed code matches the reviewed changes. The Supabase Dashboard editor is not recommended for this step because edits made there are not tracked in Git.

On macOS, install the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) if needed:

```sh
brew install supabase/tap/supabase
```

Open Terminal in a local checkout of the merged `redevella` repository. Then sign in to the CLI, replace `<project-ref>` with the reference from your Supabase URL, and deploy each function:

```sh
supabase login
supabase functions deploy create-checkout --project-ref <project-ref>
supabase functions deploy stripe-webhook --project-ref <project-ref>
```

The checked-in [`supabase/config.toml`](../supabase/config.toml) configures both functions for `verify_jwt = false`: Stripe cannot provide a Supabase user JWT to the webhook, and the checkout request is authorized by its high-entropy proposal token plus a server-side accepted-proposal check. The webhook still verifies Stripe's signature on the raw request body. Do not remove the signature check or publish the Supabase secret key.

Supabase's current CLI instructions are in its [function deployment guide](https://supabase.com/docs/guides/functions/deploy). The deployment destination is Supabase; the public Redevella website continues to use Netlify.

### 6. Test the whole flow without real card details

Use an inquiry and proposal for an email address you control. Do not use a real client's proposal for this test.

1. Submit a test inquiry and verify it still appears in `/admin` and the existing Resend messages arrive as expected.
2. In `/admin`, create a proposal with a test price and payment split, review it, approve it, and send it to your own email.
3. Open the private proposal link and accept the proposal. The page refreshes and reveals its test-mode payment panel.
4. Click **Pay deposit**. Stripe Checkout should identify the test environment; enter `4242 4242 4242 4242`, any future expiry date, and any three-digit CVC. These are Stripe test details, not a real card. [Stripe's interactive testing instructions](https://docs.stripe.com/testing#how-to-use-test-cards) describe the test card fields.
5. Complete checkout. The return page alone does not confirm payment. Wait briefly, refresh the proposal page, and confirm the deposit shows **paid** after the webhook is delivered.
6. Confirm the balance option now appears, complete the second test checkout, and confirm the balance status changes after its webhook.
7. In Stripe's test environment, confirm the test Checkout Sessions/events are present. In **Supabase → Edge Functions → Logs**, check the `stripe-webhook` function if status does not update. Never expose or send logs containing secrets.

If checkout says the payment service is not configured, check the migration, function deployments, and exact secret names/values. If checkout starts but the page remains pending, check that the Stripe endpoint is in test mode, uses the right HTTPS URL and `whsec_` secret, and listens for all four listed snapshot event types. Stripe retries failed webhook deliveries; use its test Dashboard delivery history to inspect status and retry after fixing the cause.

## What a later live-payment milestone requires

The system does **not** accept live payments today: `create-checkout` accepts only `rk_test_` or `sk_test_` keys, and `stripe-webhook` rejects events unless `livemode` is false. Do not simply swap in live keys. Live processing would require a separate reviewed code change to deliberately allow live mode, plus a separate live webhook endpoint and secret, a live launch checklist, confirmation/receipt emails, admin payment visibility, and additional operational and legal review. None of those live steps are part of this setup.

## Security boundaries

- Admin access uses the trusted `app_metadata.redevella_admin` claim and database row-level security.
- Client proposal URLs contain high-entropy tokens; only token hashes are stored. Public proposal functions do not expose internal project notes or payment provider identifiers.
- Payment tables deny direct `anon` and `authenticated` table access. The status RPC returns only payment type, amount, status, and paid time for the matching accepted proposal link.
- Checkout amounts and proposal acceptance are checked server-side. The browser cannot choose an amount or mark a payment paid.
- Stripe API and webhook secrets, and Supabase privileged keys, stay in Supabase Edge Function secrets/runtime. They must never be exposed to the browser, Netlify, source control, or chat.
- Inquiry submission and Resend email delivery do not depend on Stripe being configured.
