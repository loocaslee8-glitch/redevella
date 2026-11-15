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
3. Run `npm install`.
4. Run `npm run dev` and open http://localhost:3000.

## Scripts
- `npm run dev` — local development
- `npm run build` — production build
- `npm run start` — production server
- `npm run lint` — lint
- `npm run typecheck` — TypeScript checks

## Structure
- `app/` — routes and global styles
- `components/` — shared site components
- `public/` — static assets

## Project inquiry prototype
The multi-step project form generates a structured Markdown brief in the visitor's browser, with copy and download actions. **It does not currently transmit or persist submissions.** Do not use it as a live lead-capture system until a secure submission endpoint, storage policy, privacy notice, and notification workflow have been implemented and tested.

## International readiness
The initial public copy uses internationally understandable English and avoids country-specific assumptions. Locale routing, reviewed translation files, translated validation, localized metadata, and right-to-left testing remain work before claiming multilingual support. Currency, date, phone, and address inputs should use locale-aware formats as those features are introduced.

## Portfolio and claims
Only publish real projects, client names, testimonials, performance metrics, credentials, and outcomes that Redevella can substantiate. The portfolio route currently explains that the portfolio is being populated rather than presenting fictional case studies.

## Git workflow
Keep `main` stable. Create focused branches such as `feature/project-form` or `fix/mobile-navigation`. Open pull requests for review before merging. Never commit secrets; keep local environment files untracked.

## Before launch
- Confirm brand and domain clearance; availability and trademark status have not been verified.
- Add a real contact and project-submission workflow.
- Add privacy, terms, and cookie disclosures appropriate to the markets served.
- Configure production metadata, social images, and deployment.
- Test keyboard navigation, screen readers, contrast, mobile breakpoints, and production performance.
