# Redevella — Development Studio

An international-first website development and redevelopment studio website.

## Stack
- Next.js App Router
- React and TypeScript
- Custom responsive CSS design system
- Lucide icons

## Local development
1. Install Node.js 20.9 or later.
2. Clone this repository.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SITE_URL` to the canonical production origin when known.
4. Run `npm install`.
5. Run `npm run dev` and open http://localhost:3000.

## Scripts
- `npm run dev` — local development
- `npm run build` — production build
- `npm run start` — production server
- `npm run lint` — lint
- `npm run typecheck` — TypeScript checks

## Structure
- `app/` — routes, metadata routes, and global styles
- `components/` — shared site components
- `lib/international.ts` — locale-aware formatting and text-direction utilities
- `.github/workflows/ci.yml` — automated lint, typecheck, and production-build checks

## Project inquiry form
The eight-step form generates a structured Markdown brief and can submit it to the configured inbox through a server-side Resend API route. It sends the brief as plain text and uses the submitter's email as the reply-to address. It does not intentionally persist submissions in the application database.

Configure these server-only variables in your deployment environment:
- `CONTACT_TO_EMAIL` — currently intended to be `loocaslee8@gmail.com`
- `CONTACT_FROM_EMAIL` — a sender address on a domain verified with Resend
- `RESEND_API_KEY` — a Resend API key

The values belong in the hosting provider's encrypted environment settings or local `.env.local`, never in client-side code or Git. The example sender is a placeholder and will not work until replaced with a verified sender. The route includes input validation, a same-origin check, a request-size limit, and a honeypot field. These are baseline controls, not a complete anti-abuse solution: add durable rate limiting/abuse monitoring and test the live endpoint before advertising the form as operational. Publish an appropriate privacy notice and data-retention policy before collecting real client information.

## International readiness
The public site is currently English-only. `lib/international.ts` establishes a small foundation for locale-aware number, currency, and date formatting, plus text direction detection for right-to-left language codes. It does not add locale routing or translations. Add a locale only after its copy, metadata, form validation, and layout have been reviewed by a fluent speaker and tested. Phone and address fields still need purpose-built international handling before being collected for live submissions.

## SEO and deployment configuration
Set `NEXT_PUBLIC_SITE_URL` to the verified canonical HTTPS origin before deployment. The metadata, robots route, and sitemap use this value; the sitemap intentionally returns no entries while the canonical origin is unset, rather than publishing guessed URLs. Add a verified social preview image and review page-specific metadata before launch.

## Portfolio and claims
Only publish real projects, client names, testimonials, performance metrics, credentials, and outcomes that Redevella can substantiate. The portfolio route currently explains that the portfolio is being populated rather than presenting fictional case studies.

## Git workflow
Keep `main` stable. Create focused branches such as `feature/project-form` or `fix/mobile-navigation`. Open pull requests for review before merging. Never commit secrets; keep local environment files untracked.

## Before launch
- Confirm brand and domain clearance; availability and trademark status have not been verified.
- Verify a sender domain with Resend, add the API key and sender address to deployment secrets, and test successful delivery to the configured Gmail inbox.
- Add durable rate limiting/abuse monitoring, publish the privacy notice and data-retention policy, and test error handling before launch.
- Add privacy, terms, and cookie disclosures appropriate to the markets served.
- Configure the verified production origin, social images, and deployment.
- Test keyboard navigation, screen readers, contrast, mobile breakpoints, and production performance.
- Run the GitHub Actions checks and review their results before merging.
