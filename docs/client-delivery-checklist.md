# Client delivery checklist

## Intake receipts

- Verify the customer-facing sender in Resend before configuring `CONTACT_CONFIRMATION_FROM_EMAIL`. The shared test sender only reaches the Resend account owner. Without a configured customer sender, the on-page outcome and downloadable brief are the client’s receipt.
- Use a monitored inbox for `CONTACT_TO_EMAIL` so clients can reply to their receipts.
- The receipt follows the selected site language, with English as a fallback. It explains the email follow-up, optional introductory call and written proposal; it does not imply a booking or payment.
- In a preview environment configured with test credentials, submit a labeled test inquiry using an owned mailbox. Verify that the customer receipt actually arrives, its reply goes to the monitored inbox, and the owning inbox or Supabase workspace received the inquiry.

## Proposals

- In the admin workspace, create a test draft with agreed scope, deliverables, timeline, total, deposit (default 50%) and remaining balance. A selected package seeds the draft overview, scope and estimated price but does not determine the client’s final terms. Review and save the draft, then manually approve it before sending.
- Verify the private proposal link and PDF using your own mailbox. Check long text and totals. Use **Print or save as PDF** for proposals containing characters unsupported by the direct PDF’s fonts; inspect the saved PDF, and turn off browser print headers and footers so the private URL is not printed.
- Keep payment verification in Stripe test mode.

## Reliable proposal delivery in staging

1. Create or use a separate staging Supabase project. Apply the repository migrations in order, including `202612040001_proposal_delivery_outbox.sql`, before enabling the proposal send controls in the preview. Do not add `redevella_private` to Supabase’s exposed API schemas.
2. Configure the staging site's existing server-only `RESEND_API_KEY`, and a sender permitted for the owned staging recipient (`CONTACT_CONFIRMATION_FROM_EMAIL` takes precedence over `CONTACT_FROM_EMAIL`). Use the preview’s reachable, canonical HTTPS `NEXT_PUBLIC_SITE_URL`; do not use the production URL in staging.
3. Generate a separate random key with `openssl rand -hex 32` and store it only as a **server-only Netlify environment variable** named `PROPOSAL_DELIVERY_ENCRYPTION_KEY`. Never add a `NEXT_PUBLIC_` prefix, commit the value, or use the same key between environments. It encrypts the exact queued email (including the private link) with AES-256-GCM. The outbox holds no plaintext bearer token or email body. Keep this key and the same Resend API key until all unconfirmed attempts are resolved; otherwise the app refuses to retry. A lost key is not a reason to start over with a new token.
4. Using only an owned staging mailbox, approve and send a proposal. Confirm the private link and PDF open as soon as the message arrives and that acceptance persists even if send confirmation is still pending. Do not enable click tracking for these private URLs.
5. If the admin UI shows an unconfirmed attempt, check the Resend dashboard first. Retrying is manual and always reuses the exact saved email and idempotency key. The app stops after 23 hours from preparation, earlier than [Resend’s 24-hour window](https://resend.com/docs/dashboard/emails/idempotency-keys). If Resend already shows acceptance or a client response exists, do not send again. After expiry, reconcile with the recipient or provider records; no replacement email is sent automatically. An operator can find the internal attempt reference using the private outbox and match it to the `proposal_attempt` tag sent to Resend. Provider acceptance does not establish inbox delivery.
6. Before deploying to production, pause proposal sends while the migration and application are being rolled out; do not run old and new send handlers concurrently. During routine maintenance, a privileged database operator can purge encrypted bytes from expired attempts (without touching the proposal's link or audit trail):
   ```sql
   update redevella_private.proposal_deliveries
      set encrypted_payload = null
    where retry_until < now() and (lease_until is null or lease_until <= now())
      and encrypted_payload is not null;
   ```
   Successful finalization deletes the encrypted bytes immediately; a post-provider database error never revokes the saved link.

## Admin workspace without upgrading

Supabase’s [Free plan](https://supabase.com/docs/guides/platform/billing-faq) allows two active projects. A low-activity project can pause; check [Resume project in Supabase Studio](https://supabase.com/docs/guides/platform/free-project-pausing) before buying an upgrade or creating a replacement. If no Free project is available, the [Supabase CLI local stack](https://supabase.com/docs/guides/local-development) lets you test without changing hosted data or paying for another project. On a supported machine, install the CLI and a compatible container runtime, run `supabase init` and `supabase start` from an isolated checkout, then use local project URLs and keys in `.env.local`. Never paste a password or service-role key into GitHub or Netlify’s public variables.

Use a disposable admin and an ordinary user in the staging or local project. Confirm a signed-out browser reaches the sign-in form, only the admin can load the dashboard/project pages, incorrect passwords do not end an existing admin session, and **Sign out** clears the current browser without ending other devices’ sessions. Confirm an expired session’s write request returns a sign-in error rather than applying an edit. Test a saved draft in two tabs: one save must make the other tab reload before overwriting the draft. Test a new inquiry, PDF and proposal approval with fixtures before sending anything through a real provider.
