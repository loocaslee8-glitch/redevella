# Commercial workflow foundation

## Package inquiry

The public pricing page is a starting-scope guide for $200, $400, and $600 USD packages. A visitor can select a package and carry that interest into the project inquiry. The server resolves the package ID from the shared catalog; it does not trust a submitted amount. Redevella receives the structured inquiry and the visitor gets a receipt email when the configured Resend sender is authorized to deliver to them.

## Proposal workflow

The intended workflow is:

1. Receive and review the inquiry.
2. Prepare a written proposal with deliverables, exclusions, timing, and the final price.
3. Send the proposal for review.
4. Record acceptance, decline, or expiry.
5. Start payment only after the client accepts.

The commercial library defines the initial proposal status transitions. Proposal records and status changes are not persisted yet; there is no admin interface or customer acceptance link in this foundation.

## Payment foundation

The payment record uses integer USD cents and a small lifecycle status. No payment provider is connected, no checkout or payment endpoint is exposed, and no payment is collected by the inquiry flow. Future payment work should attach a provider reference to an accepted proposal, use signed provider webhooks for settlement status, and keep API credentials server-side.

## Netlify and email setup

Keep RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL, and optional CONTACT_CONFIRMATION_FROM_EMAIL in Netlify's server-side environment variables. The customer receipt sender must be authorized by Resend to send to arbitrary customer addresses. The shared onboarding@resend.dev testing sender is limited to the Resend account owner and is not suitable for production customer receipts. No new purchase or paid provider account is required by this change.
