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
