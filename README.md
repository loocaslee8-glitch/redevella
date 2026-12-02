# Redevella — Development Studio

An international-minded website development and redevelopment studio website. The site uses a restrained blue-and-white portal-inspired design, with an emphasis on clear navigation and straightforward project inquiries.

## Stack

- Next.js App Router
- React and TypeScript
- Custom responsive CSS design system
- Lucide icons
- Resend for server-side project inquiry email delivery

## Local development

1. Install Node.js 20.9 or later.
2. Clone this repository.
3. Copy `.env.example` to `.env.local`.
4. Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin when a verified production domain is available. Until then, the current Netlify site URL is used as the fallback.
5. Run `npm install`.
6. Run `npm run dev` and open http://localhost:3000.

## Scripts

- `npm run dev` — local development
- `npm run build` — production build
- `npm run start` — production server
- `npm run lint` — lint
- `npm run typecheck` — TypeScript checks
- `npm test` — Node.js tests for locale helpers, contact request safeguards, and inquiry delivery outcomes
- `npm run check:translations` — translation catalog coverage check
- `npm run check:page-landmarks` — ensure the root layout owns the single main landmark
- `npm run check:intake-accessibility` — verify the eight-step intake progress indicator exposes accessible progress semantics
- `npm run check:rtl-css` — flag physical horizontal layout properties that can break RTL layouts

## Structure

- `app/` — routes, page layouts, metadata routes, and global styles
- `components/` — shared navigation, locale-aware links, skip link, language provider, selector, and translations
- `lib/international.ts` — supported locales, localized public paths, locale-aware number/currency/date formatting, and text direction
- `middleware.ts` — locale-prefixed public routing and saved language preference
- `lib/site.ts` — shared canonical site origin
- `lib/metadata.ts` — reusable route-specific SEO metadata
- `lib/contact-security.mjs` — same-origin/JSON request checks and inquiry delivery outcome logic
- `scripts/test-contact-security.mjs` — tests contact request safeguards and delivery fallback behavior
- `scripts/test-international.mjs` — tests the real TypeScript locale helpers using Node's built-in test runner
- `scripts/check-rtl-logical-properties.mjs` — checks shared styles for physical horizontal offsets and alignment
- `.github/workflows/ci.yml` — automated lint, typecheck, international tests, translation, landmark, RTL CSS, and production-build checks

## Project inquiry form

**Operational status:** The repository contains a server-side `/api/contact` submission path, but live lead capture is not confirmed by code presence or a successful build. Do not advertise the form as live until the Netlify server-only variables and any required Supabase migration/RPC are configured and an end-to-end test confirms the intended receipt channel. No live inquiry was submitted during this change. The browser form also generates a structured Markdown brief that visitors can copy or download.

The eight-step form submits a structured project brief to the server-side contact endpoint. The endpoint attempts two independent receipt channels:

- **Email notification:** Resend accepts the inquiry for delivery to the configured Redevella inbox. The visitor's email is used as the reply-to address.
- **Private project record:** When both the Supabase URL and publishable (or legacy anon) key are configured, the endpoint also attempts to save the inquiry through the narrowly scoped `create_project_inquiry` RPC.

The form reports success when at least one channel succeeds. If the database save succeeds but the email notification cannot be submitted, the visitor is told the inquiry is saved and does not need to submit again. If the email service accepts the notification but database storage fails, the visitor is told about the storage issue while the email notification remains the recovery path. Without Supabase configuration, the form operates in email-only mode and does not create an application-database record.

A customer receipt email is attempted only when `CONTACT_CONFIRMATION_FROM_EMAIL` is explicitly configured. It does not fall back to Resend's shared `onboarding@resend.dev` test sender, which is restricted to the Resend account-owner inbox. A successful Resend API response means the provider accepted the message for processing; it is not proof that the recipient's mailbox ultimately received it.

Configure these server-only variables in Netlify (or `.env.local` for local development):

- `CONTACT_TO_EMAIL` — `loocaslee8@gmail.com`
- `CONTACT_FROM_EMAIL` — `Redevella <onboarding@resend.dev>` for account-owner testing
- `RESEND_API_KEY` — a Resend API key
- `CONTACT_CONFIRMATION_FROM_EMAIL` — optional customer receipt sender; set only after verifying the sender with Resend

Keep all four values server-side; never use a `NEXT_PUBLIC_` prefix or commit the API key. Resend's shared `onboarding@resend.dev` sender can deliver only to the email address associated with the Resend account. Confirm that the account-owner email matches the configured recipient before testing. Sending from a Redevella-branded address or delivering to other recipients requires a domain you control and have verified with Resend.

The endpoint requires a same-origin browser request (using the `Origin` header or Fetch Metadata fallback), JSON content type, valid fields, explicit consent, and a bounded request size. The request stream is read incrementally and cancelled as soon as it exceeds 32 KB, including when `Content-Length` is absent or inaccurate. It also uses a honeypot. These are baseline CSRF and validation controls, not durable abuse prevention. Add durable rate limiting and abuse monitoring before actively promoting the form. The privacy notice at `/privacy` describes optional Supabase storage and the email service providers; review it for the jurisdictions where you operate.

## International readiness

The shared locale registry and formatting helpers live in `lib/international.ts`. The language selector currently offers English, Portuguese, Spanish, Arabic, German, and French; the first-pass UI copy is in `components/language-provider.tsx` and `components/translations.ts`. Untranslated keys display their English source text. Number, currency, and date helpers use the selected locale through the browser's `Intl` APIs. Arabic receives a right-to-left document direction. Shared marketing styles use logical horizontal properties for alignment, spacing, and positioning, while email, URL, and telephone inputs remain left-to-right inside RTL forms. The `check:rtl-css` script guards the shared styles against new physical horizontal layout declarations; this is groundwork, not a substitute for full RTL browser and fluent-speaker QA.

The translation-coverage check validates that each catalog entry has a non-empty value for all five non-English locales. This checks presence only; it cannot assess grammar, cultural suitability, terminology, or legal accuracy. All translations remain first drafts and need fluent-speaker review.

The public marketing routes use locale-prefixed URLs (`/en`, `/pt`, `/es`, `/ar`, `/de`, and `/fr`). Middleware redirects unprefixed public URLs to the selected locale, rewrites localized requests to the existing App Router pages, and stores the selected locale in a first-party HTTP-only cookie. Internal marketing links preserve the active locale. The server-rendered document language and text direction follow the route locale. Page titles and descriptions use first-pass locale translations. Because non-English body copy, legal content, form flows, and RTL behavior have not yet completed fluent-speaker and browser review, `SEO_READY_LOCALES` currently contains only English: non-English routes are marked `noindex`, omitted from the sitemap, and excluded from `hreflang` alternates until reviewed. The English sitemap therefore contains nine public URLs. Add a locale to `SEO_READY_LOCALES` only after its content and behavior have been approved. The sitemap and middleware share the public route registry in `lib/international.ts`, reducing the risk that a new marketing page is included in one but omitted from the other. Admin, API, and private proposal routes remain outside the localized public route set and are disallowed in `robots.txt`. The middleware continues to enforce the existing Supabase admin authentication check.

Untranslated keys continue to fall back to their English source text. The automated coverage check verifies catalog completeness only; it cannot assess grammar, cultural suitability, terminology, or legal accuracy. The full site, form validation and messages, legal content, and Arabic RTL layouts still need fluent-speaker and browser QA before international campaigns. Phone and address fields also need purpose-built international handling before being collected for live submissions.

## SEO and deployment configuration

The site uses route-specific titles, descriptions, canonical URLs, and Open Graph metadata. `robots.txt` and `sitemap.xml` share the same canonical-origin helper so their URLs remain consistent. Set `NEXT_PUBLIC_SITE_URL` to the verified production HTTPS origin after a custom domain is purchased and connected; until then, `https://redevella.netlify.app` is the fallback.

A verified social preview image and Search Console verification remain launch tasks. Verify the localized redirects, canonical URLs, `hreflang` output, and sitemap on the deployed Netlify preview before merging. The route architecture now provides locale-prefixed URLs, but do not treat alternates as production-ready for a locale until its URL resolves correctly and its content has been reviewed as genuinely localized.

## Portfolio and claims

Only publish real projects, client names, testimonials, performance metrics, credentials, and outcomes that Redevella can substantiate. The portfolio route currently explains that the portfolio is being populated rather than presenting fictional case studies.

## Git workflow

Keep `main` stable. Create focused branches such as `feature/project-form` or `fix/mobile-navigation`. Open pull requests for review before merging. Never commit secrets; keep local environment files untracked.

## Before launch

- Purchase and connect a Redevella domain; availability and trademark status have not been verified.
- Configure the Resend API key and sender/recipient variables as Netlify server-side environment variables, then test delivery to the account-owner inbox.
- Before sending from a Redevella-branded address or to other recipients, verify a domain you control with Resend and update the sender address.
- Add durable rate limiting/abuse monitoring and review privacy, terms, and cookie disclosures for applicable markets before actively promoting the form.
- Configure the verified production origin, social images, and Search Console.
- Review translations with fluent speakers and complete responsive, keyboard, screen-reader, contrast, and RTL testing.
- Confirm private admin and proposal pages remain non-indexable and use the root layout's single main landmark.
- Run `npm test`, lint, typecheck, translation coverage, landmark, intake-accessibility, RTL CSS, and production-build checks; review GitHub Actions before merging.

## Proposal management

See `docs/proposal-management-setup.md` for Supabase account setup, environment variables, migration instructions, and security boundaries. Admin access is controlled by a trusted Supabase `app_metadata.redevella_admin` claim and row-level security; Netlify never needs a service-role key. The optional Stripe test foundation uses private Supabase Edge Functions and test-only credentials, with verified webhooks and payment records. Live payments remain disabled. Apply and review the relevant migrations before using the workspace.
