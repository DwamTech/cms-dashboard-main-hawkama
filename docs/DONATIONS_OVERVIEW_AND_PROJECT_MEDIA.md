# Donations overview and project media

The overview separates administrative publication from actual donation eligibility. A protected, read-only Laravel `GET /api/admin/donation-projects/summary` aggregates all projects, independently of pagination, using the existing public campaign policy. The existing `donations.projects.view` permission protects the endpoint. No payloads, donor details or financial mutations are introduced.

Administrative cards show draft, published, paused, closed and archived counts and link to the corresponding existing project filter. Campaign cards show active, funded, expired without full funding, upcoming, temporarily reserved and generic closed states. These campaign labels describe projects visible to visitors. Private lifecycle states remain excluded from those six cards. Funding takes precedence over expiry; generic manual closure is not reinterpreted as an expiry event. Publication does not imply donation eligibility, and funding does not imply implementation completion.

Project details now show a media section before the project facts, including an explicit empty state, an image gallery, a cover badge, image zoom with keyboard dismissal, and native video controls. Previews continue to use the existing validated URLs and authenticated attachment BFF; no public storage access was enabled. Broken previews provide a fallback. Optional null project categories are normalized to absent category fields, matching Laravel's actual resource contract.

Validation:

- Laravel isolated SQLite: `PublicProjectHistoryTest` — 11 tests, 172 assertions, including aggregate counts, exact deadline boundary, funding precedence, reservation distinction and denied actors.
- Dashboard Donations suites — 615 tests passed; TypeScript and scoped ESLint passed.
- `node DwamCMS/docs/donations/uat008/run-browser.mjs --dashboard-only` from the workspace root: real Laravel/Admin login, aggregate overview, protected image loading, zoom and Escape dismissal at 1440px and 390px, with no horizontal overflow or browser JavaScript errors. Uses disposable database/storage and synthetic fixtures; no financial submission. Evidence: `DwamCMS/docs/donations/uat008/dashboard-browser-results.json` and the matching screenshots.
- Native video playback was added; this run verified real image loading and did not certify an external video source.

Existing human application database, scheduler and payment activation settings were not modified.

Project validation follow-up: publication failures now show an Arabic explanation and explicit links to the relevant allowed edit fields. The existing backend acceptance-period error targets a missing start first, otherwise the end. Edit links focus and scroll to that control, with a visible highlight. Form validation shows a summary and inline errors, focuses the first editable invalid field and provides field navigation. Unknown status failures do not invent an editable field. Backend validation remains authoritative. The isolated dashboard browser harness additionally verifies real 422 publication failures for a missing start and expired end, cross-page focus, and missing-title focus at both viewport widths.
