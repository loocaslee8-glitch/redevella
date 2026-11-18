# Commercial workflow

## Inquiry and package selection

The public pricing page presents $200, $400, and $600 USD packages as starting points, not fixed commitments. Each package button opens the shared project inquiry with that package preselected. The visitor can review the selection before submitting; the package ID is resolved by the server from the shared catalog rather than trusting a submitted price.

Inquiry submissions continue to use Resend for the Redevella notification and customer receipt. When the Supabase public URL and publishable key are configured, the validated inquiry is also saved as a private project record through a narrowly scoped database function.

## Proposal and project workflow

1. Review new inquiries in the private admin dashboard.
2. Update project status and private internal notes as work progresses.
3. Prepare and save a proposal draft. The scope, deliverables, exclusions, assumptions, timeline, milestones, price, deposit percentage, revisions, and acceptance terms are editable for each project.
4. Review the proposal and explicitly approve it before sending.
5. The client receives a private proposal link. The same approved proposal data powers the webpage and downloadable PDF.
6. Record the client's acceptance or decline through the proposal page. Acceptance updates the project status.

Proposal versions and project records are stored in Supabase. Admin access is based on a trusted `app_metadata.redevella_admin` claim and row-level security. Public clients cannot directly query project tables; their proposal link only provides the approved proposal fields and the accept/decline action.

## Payment boundary

Proposal pricing includes a configurable deposit percentage, defaulting to 50%, with the remaining balance shown as due before handover. The current code contains payment status types only. No payment records, checkout endpoint, Stripe integration, webhook processing, receipt automation, or payment collection is active. Do not represent proposal acceptance as payment.

The next payment milestone should use Stripe test mode first, attach payments to accepted proposal versions, verify signed webhook events, and keep all Stripe secrets server-side. Live charges should remain disabled until separately reviewed and explicitly authorized.

## Netlify and email setup

Keep `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`, and optional `CONTACT_CONFIRMATION_FROM_EMAIL` in Netlify environment variables. The customer receipt sender must be authorized by Resend to send to arbitrary customer addresses. Resend's shared `onboarding@resend.dev` testing sender is limited to the Resend account owner and is not suitable for production customer receipts. No new purchase or paid provider account is required for the current inquiry and proposal workflow.
