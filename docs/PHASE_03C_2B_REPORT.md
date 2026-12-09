# Phase 03C-2B — Global Donations Records and Detail Dashboard

Date: 2026-10-24 (Africa/Cairo). Scope: `cms-dashboard` only. Verdict: **COMPLETE for implemented local/synthetic acceptance**. Live Laravel, MySQL and production acceptance remain unverified.

## A. Baseline

Preserved all existing uncommitted dashboard work through Phase 03C-1 and backend work through Phase 03C-2A/F1. The initial full dashboard run confirmed **1,494 passing tests in 205 files**. Final comparison retains every original file/test name and passing outcome and adds 106 record tests. No reset, branch switch, commit, push or deployment occurred.

Read dashboard AGENTS.md/CLAUDE.md, installed Next.js 16 asynchronous page/search-parameter guidance, Phase 03C-1 report, backend Phase 03C-2A report/API handoff/F1 report, actual backend routes/controllers/requests/resources, current donor contracts/SSR/repositories, shared components, authorization/navigation/session code and exact money/date formatter. Public frontend instructions were inspected read-only.

Backend F1's reported 163 SQLite Donations and 208 Payments successes are historical evidence, not backend tests rerun in this dashboard phase. Backend and public frontend were read-only. No Laravel process, customer-record query, database operation, upload, provider call, schema operation or production configuration change was executed.

## B. Verified Global Admin API

Authority: `DwamCMS/routes/api.php`, `AdminDonationRecordController`, `IndexAdminDonationRecordRequest`, `AdminDonationRecordResource`, `AdminDonorDonationController` and the approved backend handoff.

| GET endpoint after `/api` | Permission / actual response |
| --- | --- |
| `/admin/donations` | Sanctum + active dashboard actor + `donations.donations.view`; Laravel resource paginator |
| `/admin/donations/{donation}` | Same authority; `{data: AdminDonationRecordResource}`; canonical positive 1–19 digit numeric-key locator; missing 404 |
| `/admin/donors/{donor}/contributions` | Donation-view; Admin record paginator; parent-scoped, descending created_at/id; legacy scoped pagination behavior |
| `/admin/donors/{donor}/contributions/{donation}` | Donation-view; same Admin resource; explicit cross-donor 404 |

Donor identity/detail separately requires `donations.donors.view`. Manage, donor-view, project or reconciliation grants do not imply donation-view. Ordinary active admin follows existing permission policy; delegated actors need the exact grant. All twelve Donations permission strings and supervisor presets are unchanged. The two read permissions were already marked available in module metadata; they now have the new functional records destination as well as existing donor views.

The Admin resource supplies string id/donor_id/amount_minor, reference, currency, persisted donation/reservation states, nullable created_at, public anonymity, nullable project reference/title and is_general. New global/detail contracts require actual string locators and positive canonical integer-string money. They reject numeric ids/amounts, leading zeroes, missing fields, invalid dates/currencies and out-of-range integers. Donation ids respect the global route's 1–19 digit restriction; donor locators/amounts fit unsigned BIGINT decimal strings. Unknown response fields and upstream links are discarded, preventing private metadata from reaching views.

Global pagination defaults to 15, max 100; page 1–10,000. `meta.current_page`, last_page, per_page and total are safe validated integers, with page length bounded by per_page. Ordering is Laravel's created_at DESC/id DESC. No public endpoint or receipt flow is used.

## C. Donations List

Route: `/dashboard/donations/records`, Arabic **سجلات التبرعات**. Authenticated SSR calls the donation-view guard before protected reads. Reuses `serverApiClient` with fixed GET path, exact 200 success, server-only bearer session and no-store. No browser BFF, generic proxy or new Client Component data model was added.

The responsive table/card list shows reference linked by the unchanged actual string id, exact amount/currency, separate donation/reservation labels, project reference/title or general/unavailable indication, and Cairo creation date. It does not fetch/display donor names, contacts or invented identity. `meta.total` is labeled number of matching records, not a financial amount. No arbitrary sorting, charts, exports, totals, receipt or financial mutation action exists.

All supported filter controls are implemented:

| Parameter | Dashboard validation |
| --- | --- |
| `status` | initiated / confirmed / cancelled |
| `reservation_state` | none / active / converted / released |
| `currency` | Exactly three uppercase ASCII letters; historical currencies retained |
| `project_id`, `donor_id` | Canonical positive decimal strings, at most 9223372036854775807; no numeric conversion |
| `reference` | Exact match, 1–64 ASCII characters, first alphanumeric then alphanumeric/underscore/hyphen |
| `date_from`, `date_to` | Both or neither; real YYYY-MM-DD dates, ordered, maximum difference 366 days |
| `page`, `per_page` | Canonical bounded values: 1–10,000 / 1–100 |

Blank ordinary form controls are omitted; invalid, repeated/array or unsupported nonempty parameters fail closed with Arabic alert guidance and **no upstream record request**. Dates stay exactly as entered and are explicitly labeled UTC. Backend inclusive UTC-day semantics are retained, not converted from Cairo dates. The UI separately explains that timestamps display in Cairo. Form submission omits page, resetting pagination. Previously entered bounded known fields remain available for correction; unexpected/private query fields are not echoed.

Internal first/previous/next links preserve validated filters. They never follow backend URLs, infer totals from page size or load all records. Next is not offered beyond the API's page ceiling. Empty and out-of-range pages retain filter/reset/first-page controls. Upstream 422 gets a generic rejected-filter state, distinct from local invalid input and a valid empty result.

## D. Donation Detail

Route: `/dashboard/donations/records/[id]`. Donation-view guard precedes lookup. Invalid identifiers cause no upstream request; a valid missing record uses a record-specific not-found state. Returned identity must exactly equal the requested string id. No Number/parseInt/float conversion is used for record ids or filter identifiers.

Read-only sections show record locator/reference/Cairo timestamp, exact amount/currency, distinct persisted states, project/general context, non-PII donor locator and public-display anonymity preference. A null project with `is_general=false` explicitly remains **بيانات المشروع غير متاحة**, distinct from **تبرع عام**. Null timestamps remain unavailable rather than invented dates.

The **عرض بيانات المتبرع** link requires independent donor-view and an id the existing donor route can safely represent. That existing route consumes a safe numeric donor resource, so ids above 9007199254740991 are displayed as locators but not linked. This lexical bound does not round an identifier or fabricate a destination. Global list/detail never enrich donor PII, even when both grants are present; following the separately guarded donor link is a distinct navigation/read.

Public anonymity is labeled as a public-display preference. Donation confirmation is not called paid, revenue or provider settlement. Unknown future persisted state codes remain visible with an unknown-state label rather than being mapped to a known financial outcome.

## E. Donor History Compatibility

Existing Admin history schemas now consume optional canonical string `id` and `donor_id` additions while retaining the existing field/amount compatibility. Older responses lacking an id still display plain references, preserving all prior tests and avoiding guessed links. A malformed present locator fails validation instead of being coerced.

Modern history references link to `/dashboard/donations/donors/[id]/contributions/[recordId]`. This new page independently requires **both** donor-view and donation-view before either identity or contribution fetch. It verifies the safe parent and string child, loads current donor context, then uses the exact **scoped** backend detail endpoint. Returned child id and donor_id must both match. Missing/unavailable/denied donor context prevents the scoped detail request. Cross-donor 404 has no global-detail fallback. The page retains a link back to the same donor history.

Only donor id/name from the authorized context reach the server-rendered scoped detail component; contact/consent fields are omitted. Public/donor-owned contribution APIs are unchanged and never called here. Existing legacy no-locator browser fixtures continue to work.

## F. Financial Interpretation

Reuses `formatDonationMoney` and its BigInt division/remainder arithmetic: JPY zero decimals, KWD/BHD three, remaining currencies two, matching the established backend convention. Positive string minor units are validated up to the physical unsigned BIGINT ceiling; unsafe JSON numeric payloads fail closed, never round or become zero.

Examples verified in unit/browser fixtures: `9007199254740993` EGP → `90,071,992,547,409.93 EGP`; `12345` KWD/BHD → `12.345 KWD/BHD`; JPY displays whole units. Multiple currencies remain independent. No mixed-currency totals, paid/gross/net/refund balances, reservation counters, settlements or reporting statistics are inferred. Persisted donation and reservation states stay separate from Payments/settlement contracts.

## G. Authorization and Privacy

| Actor | Global list/detail | Donor link | Identity-bearing scoped detail |
| --- | --- | --- | --- |
| Donation-view only | Allowed | Absent; no donor fetch | Denied before reads |
| Donor-view only | Denied | Existing donor pages only | Denied before reads |
| Both grants | Allowed | Allowed for safe donor id | Allowed through scoped endpoint |
| Project-only, manage-only, reconciliation-only or no grants | Denied | No new authority | Denied |
| Ordinary active admin | Existing ordinary permission policy | Safe-id rule still applies | Allowed |

Navigation now offers **سجلات التبرعات** only to donation-view authority. The Donations parent can land directly on records for a donation-view-only actor without granting projects/categories/donors. Existing menu entries remain. Shared breadcrumbs are generic Arabic labels and contain no record reference or PII.

Record layout uses force-dynamic, revalidate=0 and noindex/nofollow/noarchive. Existing proxy private-data protection extends precisely from donors to the records subtree: private/no-store/max-age=0, no-referrer and X-Robots-Tag. Browser checks verify actual response headers and robots metadata. Missing-cookie login callbacks strip record filters rather than duplicating references/donor locators into login URLs. Feature links disable prefetch. Sanctum tokens remain server-only; no raw API response, SQL/provider message, body telemetry, analytics or browser storage is introduced. Nested error UI ignores raw error objects and offers generic retry.

**Logging/history implications:** supported reference/donor/project filters necessarily appear in GET URLs and can remain in browser history, reverse-proxy/CDN/Laravel access logs and APM. Private/no-store/no-referrer does not erase those records. Review query redaction, response-body/session-replay capture, staff access and retention before production acceptance. No production proxy, logging or security policy was changed. All QA data is synthetic.

## H. Files Changed

Added `src/features/donations/records/`:

- `records.contracts.ts`: exact resource/paginator validation, strict bounded query parser, lexical identifier bounds and internal pagination.
- `records.repository.ts`: fixed authenticated list/detail/scoped GETs and acknowledgement identity checks.
- `records.server.ts`: guards/session/route handling and identity-before-scoped sequencing.
- `records-views.tsx`, `records.module.css`: Arabic filter/list/detail/meaning/error UI and local responsive styling.
- `records.test.tsx`, `records.server.test.tsx`: 106 contract/repository/filter/precision/view/permission/privacy/server/page tests.

Added protected routes under `src/app/(protected)/dashboard/donations/records/`: `page.tsx`, `[id]/page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`; plus `donors/[id]/contributions/[recordId]/page.tsx`.

Modified:

- `src/features/donations/donors/donors.contracts.ts`, `donors-views.tsx`: additive safe locator consumption and scoped link.
- `src/core/authorization/dashboard-access.ts`: records grant mapping and both-grant protection for nested contribution detail.
- `src/shared/components/layout/dashboard-navigation.ts`, `dashboard-breadcrumbs.ts`: real records entry, parent accessibility and Arabic breadcrumbs.
- `src/proxy.ts`: private records response/login-query protections.
- Three existing exact navigation expectations in `donations.test.tsx`, `categories/categories.test.tsx`, `donors/donors.test.tsx`: append the authorized new destination while retaining all old destinations, negative checks and original names. No assertion was loosened/skipped to obtain a green run.
- This report and `docs/phase-03c2b/` baseline/full test JSON, compact comparison, browser harness/manifest and 54 screenshots. `failed-browser-run.json` records intermediate harness selector failures and is superseded by final `browser-results.json`.

Backend/public frontend, Payments, project/category/media business implementation, shared UI primitives, actual environments, dependencies/lockfile, schema/migrations, production reverse proxy and financial services were not edited. Existing uncommitted backend/F1 and other workspace changes remain preserved.

## I. Tests

| Executed gate | Actual result |
| --- | --- |
| Initial full dashboard baseline | **1,494 passed**, 205 files |
| Focused record suites | **106 passed**, 2 files |
| Donations + auth + authorization + shared layout regression | **788 passed**, 32 files |
| Full `npm test` JSON run | **1,600 passed**, 0 failed, 207 files |
| Baseline file/name/status comparison | **All 1,494 retained/passing**; no removed or failing original names |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS, 0 errors; same 3 inherited warnings |
| `npm run build` | PASS, new protected routes are dynamic |
| `git diff --check` | PASS |
| Final Chrome synthetic browser harness | PASS at 1440×1000 and 390×844 |

Inherited lint warnings remain the Gallery mapper and join-applications unused variables plus tourism image warning. An initial typecheck saw stale generated Next dev/production route types immediately after adding a layout; production build regenerated matching types and the explicit typecheck passed. No generated-type assertion, TS option or lint rule was disabled.

New coverage includes string ids/donor ids, >2^53 and uint64 amounts, required fields/null relationships, malformed envelopes/unsafe JSON numbers, exact identity matching, all supported state filters, signed-64 id filter bounds, exact references, 366/367-day/leap-year UTC ranges, duplicate/unknown query rejection, no-fetch invalid inputs, filter-preserving pagination, unknown state display, unavailable versus empty, session/401/403/404/422/503/network handling, independent grants, safe donor links, scoped membership/404 without fallback, no receipts/mutations/storage/telemetry, actual pages and guard-before-read behavior. Existing project CRUD/lifecycle/media, categories, donors, all twelve grants and other CMS tests remain green.

Evidence: [test-results.json](phase-03c2b/test-results.json), [full-tests.json](phase-03c2b/full-tests.json), [baseline-tests.json](phase-03c2b/baseline-tests.json). Run `node docs/phase-03c2b/compare-tests.mjs` after generating the two JSON snapshots to reproduce the exact-name comparison.

## J. Browser Review

Production Next on **3327**, isolated Node synthetic upstream on **3326**, temporary external Playwright and local headless Chrome. No request reached Laravel. Every upstream request is asserted GET; no financial mutation request occurs. The runner closes its browser and owned servers. No new application dependency is installed.

At both widths, verified global list and all donation/reservation filter values; exact currency/reference filters; UTC-day boundary inclusion/exclusion with unchanged query dates; keyboard pagination preserving filters; exact large id/amount and EGP/KWD/BHD/JPY; global detail; general versus unavailable project/null date; long Arabic content; donor-link permission and unsafe donor-id omission; modern scoped history link/detail; cross-donor 404 with no global fallback; donation-only parent navigation; donor/project/manage/reconciliation/no-grant denial without unauthorized reads; expired/missing session; upstream 401/403/422/503 and malformed numeric payload; empty/out-of-range/duplicate/partial-date query behavior; actual privacy/noindex headers and absence of private app storage. No document overflow or page errors occurred.

Visual review caught an inherited responsive-table caption interaction: a caption in a display-block table shrank to a vertical strip. Added a local container-rule caption width/display fix, without changing shared components. Local fixed desktop column proportions also keep long project text from crowding amounts/states. The final harness asserts readable caption width and reruns against the rebuilt final styles. Intermediate failures were selectors for repeated amounts, bare project text and Next's route-announcer alert; scoped selectors now target the intended feature elements.

All **54 screenshot filenames**, observations and sanitized fixture requests are in [browser-results.json](phase-03c2b/browser-results.json). Representative evidence:

- [Desktop filters](phase-03c2b/1440-admin-filters.png)
- [Desktop list and large amount](phase-03c2b/1440-list-large-amount.png)
- [Mobile record cards](phase-03c2b/390-list-large-amount.png)
- [Currency/reference filter](phase-03c2b/390-currency-reference.png)
- [UTC date guidance](phase-03c2b/390-utc-guidance.png)
- [Keyboard pagination](phase-03c2b/1440-keyboard-pagination.png)
- [Large-id detail](phase-03c2b/390-detail-large-id.png)
- [General donation](phase-03c2b/390-general-detail.png)
- [Unavailable project/date](phase-03c2b/390-missing-project-date.png)
- [Separately authorized donor link](phase-03c2b/390-donor-link.png)
- [Donation-view only](phase-03c2b/390-donation-view-only.png)
- [Scoped contribution detail](phase-03c2b/390-scoped-detail.png)
- [Cross-donor refusal](phase-03c2b/390-cross-donor-404.png)
- [Duplicate-query guidance](phase-03c2b/390-duplicate-query.png)
- [Unavailable backend](phase-03c2b/390-unavailable.png)

Desktop list/mobile cards/detail/donor-context screenshots were visually inspected. Shared-shell internal scrolling means captures show its visible pane; the harness scrolls record sections into view for relevant captures. Browser viewport checks do not certify physical devices or exhaustive accessibility.

Reproduce after `npm run build`: set process-local `PLAYWRIGHT_MODULE` to an installed external Playwright entry point, then run `node docs/phase-03c2b/browser-review.mjs`. Optional CHROME_PATH overrides Windows Chrome; ports 3326/3327 must be free. This phase does not need a synthetic media-origin CSP override because its screens render no remote images/videos.

## K. Remaining Backend Gaps

No Admin receipt metadata/list/download/reissue contract or approved receipt permission exists. Public/donor-owned receipt downloads and recovery capabilities remain separate authority and are not reused. No financial-reporting/statistics/net/refund/settlement API is substituted by paginator counts or donation confirmation.

Backend global sort/count/filter index planning and concurrent pagination behavior still need isolated MySQL EXPLAIN/load acceptance. Exact unsigned BIGINT driver serialization, 20-digit application-wide locator handling, production logging/cache posture and real authenticated Laravel integration remain unverified. The existing donor page's safe numeric contract limits donor navigation; no rounding workaround was added. Legacy Admin history without locators remains readable but cannot offer fabricated detail destinations.

## L. Next Phase Readiness

The global and scoped dashboard record experience is ready for isolated staging acceptance with synthetic records: verify real actor/session authority, permission combinations, exact string serialization, UTC boundaries/Cairo display, scoped ownership, cache headers/log redaction and query performance. Backend F1's separate MySQL preflight requirements remain mandatory before any operational-engine test.

Keep receipt administration and financial reporting as separately approved backend-first decisions with explicit resources, permissions, audit/privacy and accounting semantics. No receipt/reporting/financial write UI should be added based on these read contracts. No later phase was started here.

## M. Final Verdict

**COMPLETE for Phase 03C-2B local/synthetic acceptance.** Read-only global records, validated UTC filters, exact string-identifier detail, safe donor navigation and independently guarded scoped contribution detail are integrated with shared Arabic RTL UI. All 1,494 baseline tests plus 106 new tests pass, together with typecheck/lint/build and desktop/mobile synthetic QA.

**NOT VERIFIED:** live Laravel/customer-data integration, MySQL, production performance/logging/cache behavior, physical devices, exhaustive accessibility or deployment. No backend/public frontend/financial mutation, real record access, commit, push or deployment occurred.
