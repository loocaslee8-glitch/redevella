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

## Project inquiry prototype
The multi-step project form generates a structured Markdown brief in the visitor's browser, with copy and download actions. **It does not currently transmit or persist submissions.** Do not use it as a live lead-capture system until a secure submission endpoint, storage policy, privacy notice, and notification workflow have been implemented and tested. The contact page states this limitation explicitly.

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
- Choose a destination inbox or CRM for project inquiries.
- Implement and test secure server-side submission, data retention, privacy notice, and notification workflow.
- Add privacy, terms, and cookie disclosures appropriate to the markets served.
- Configure the verified production origin, social images, and deployment.
- Test keyboard navigation, screen readers, contrast, mobile breakpoints, and production performance.
- Run the GitHub Actions checks and review their results before merging.
