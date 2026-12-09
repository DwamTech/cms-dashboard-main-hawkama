# Phase 03C-1 — Donor Directory and Donor-Scoped Contribution History

Date: 2026-10-24 (Africa/Cairo). Scope: `cms-dashboard` only. Verdict: **COMPLETE for local/synthetic acceptance**. Live Laravel and production acceptance remain unverified.

## A. Baseline

Preserved all existing uncommitted Phase 03A through 03B-3 work. This workspace also contained a partial donor implementation, 75 donor tests and an interrupted desktop browser run; those were reviewed and completed. No reset, branch switch, commit, push or deployment occurred.

The initial full-suite snapshot contains all **1,417 passing baseline tests in 203 files**, plus the 75 pre-existing donor tests. Final comparison excludes only the two new donor suites from that baseline and checks each original file/test name remains present and passing. The final suite has **1,494 passing tests in 205 files**, including 77 donor tests. No baseline names were removed, renamed, skipped or allowed to fail.

Read dashboard `AGENTS.md`/`CLAUDE.md`, the preceding five phase reports, installed Next.js 16 page/search-parameter guidance, existing Donations repositories/contracts/formatters, authorization and session infrastructure, shared list/detail/table components and public frontend instructions. Inspected Laravel routes, donor/history controllers/resources/models, profile request/service, donor/history feature tests and receipt download authorization/service read-only. No Laravel process, database test, migration, seeder, customer-record query, storage operation or provider call was executed.

## B. Verified Backend Donor Contracts

All Admin endpoints below require `auth:sanctum`, active `dashboard.actor`, and the indicated exact permission. Source: `DwamCMS/routes/api.php:93,102`, `AdminDonorController`, `AdminDonorDonationController`, `DonorResource`, `DonationHistoryResource`, `Donor`, `Donation` and `DonationModel`.

| Admin endpoint after `/api` | Permission | Actual response and behavior |
| --- | --- | --- |
| GET `/admin/donors` | `donations.donors.view` | Resource paginator, descending donor id; eager loads preferences |
| GET `/admin/donors/{donor}` | `donations.donors.view` | `{data: DonorResource}`; preferences loaded; default numeric id binding; missing donor 404 |
| GET `/admin/donors/{donor}/contributions` | `donations.donations.view` | Donor-scoped resource paginator; project loaded; descending created_at, then id; missing donor 404 |
| GET `/admin/donors/{donor}/contributions/{donation}` | `donations.donations.view` | `{data: DonationHistoryResource}`; numeric donation id binding; explicit cross-donor 404; inspected only, never called by this phase |

Both lists default `per_page` to 15 and clamp to 1–100; Laravel resolves `page`. Resource paginator has `data`, `links` and `meta`, including current_page, last_page, per_page and total. The dashboard consumes those four validated meta fields and constructs its own internal links; upstream URLs are discarded.

Donor list supports exact `privacy_state` and a SQL LIKE substring `search` on **name only**. The controller does not validate these values itself. Verified accepted privacy values in `UpsertDonorProfileRequest` are `active`, `private`, `public_name`; dashboard labels are نشط، خاص، اسم معلن. SQL LIKE wildcard behavior remains Laravel's behavior; the dashboard does not claim literal wildcard escaping or email/phone search.

DonorResource exposes id, uuid, nullable name/email/phone/locale, privacy_state, nullable email_verified_at/phone_verified_at and loaded preferences. Preferences contain email_consent, sms_consent, project_updates_consent, receipt_consent, consented_at and revoked_at. The actual serializer defaults absent preference booleans to false; it can therefore hide the distinction between no preference row and explicit false. The dashboard displays the returned value and does not reconstruct missing backend consent provenance. Defensive absent/null preference fields render unavailable, never invented approval.

Although the model has nullable `user_id`, the Admin resource omits it and provides no guest/account classification. The UI cannot distinguish guest from account-linked records from this response. Contactless guest-shaped fixtures are supported without inventing an account relationship. Verification timestamps are labeled as contact-verification dates, with an explanation that they do not establish identity.

History fields: reference, amount_minor, currency, status, reservation_state, nullable created_at, is_public_anonymous, nullable project `{reference,title}`, and is_general. It exposes **no donation id/uuid, payment state, receipt metadata or settlement record**. Project may be absent even for a nongeneral record; the UI preserves that unavailable-project state.

401/session-invalid redirects to login, 403 to existing no-access, 404 to a donor-specific missing state. Network, timeout, malformed response and upstream unavailable responses render generic unavailable UI. Raw backend messages, private error fields and stack traces are not rendered or logged by the donor feature.

## C. Navigation

Added functional **المتبرعون** → `/dashboard/donations/donors` under Donations. A donor-only actor receives that accessible parent destination and cannot gain project/category access. A contribution-only or donor-manage-only actor receives no donor-directory entry. Both read grants are independently necessary for the nested history route. Ordinary active admin uses the existing ordinary Laravel/dashboard permission policy; no new bypass or role preset was added.

Existing overview, projects, categories and shared CMS destinations remain. The twelve Donations permission strings are unchanged. Donor-view and donation-view metadata are marked available; unimplemented operations retain their existing status. Added generic Arabic directory/detail/history breadcrumbs without putting donor names or contact data into the shared shell.

## D. Donor Directory

Route: `/dashboard/donations/donors`. Authenticated server rendering calls `requireDashboardPermission('donations.donors.view')` before the fixed upstream GET. No browser JSON endpoint or generic proxy was added.

The directory shows name, numeric record identifier, privacy state and whether contact information is available in detail. Email, phone, consent fields, uuid and unconsumed metadata are absent from directory output. Counts use `meta.total`, never page length.

GET filters provide name search, supported privacy state and page size. Search is trimmed, limited to 100 Unicode characters and rejects control characters. Page is a canonical positive safe integer bounded to 1,000,000; per_page is 1–100. Unknown filters, invalid values and repeated/conflicting parameters are omitted. Applying filters resets page. Query strings contain the supported name search only; there are no contact-field query controls. Pagination keeps the validated filters, offers previous/next where applicable and a first-page link after page one, including out-of-range empty pages. No upstream link is followed.

## E. Donor Detail

Route: `/dashboard/donations/donors/[id]`. Requires donor-view before any personal-data read. Canonical positive safe numeric ids only; invalid ids cause no donor API request. The validated resource must identify the requested donor, otherwise it fails as unavailable.

Displays actual name/contact/locale/privacy/contact-verification dates and read-only consent preferences with nullable dates. Null and absent values remain unavailable. No donor edit, account link, consent mutation or export action exists. The contribution-history link is offered only with donation-view in addition to the already-required donor-view. Page titles remain generic and contain no private name/contact information.

## F. Contribution History

Route: `/dashboard/donations/donors/[id]/contributions`. Both donor-view and donation-view guards complete **before either donor identity or contribution requests**. It reads donor context first; missing, denied, malformed or unavailable donor context prevents the history request. Only numeric id and name are supplied to the server-rendered history view, omitting contact and consent fields.

Records show reference as plain text, exact amount/currency, distinct donation and reservation labels, Cairo creation date, project reference/title or general/unavailable indication, and public anonymity. No donation-detail or receipt link is authored. History forwards only page/per_page; directory search/privacy are never forwarded to it. Empty history and out-of-range pages retain navigation.

Reuses the existing BigInt minor-unit formatter: JPY zero digits, KWD/BHD three, remaining currencies two, matching the previously inspected backend convention. Canonical integer strings and safe nonnegative JSON integers are accepted; unsafe numeric payloads fail visibly. Synthetic `9007199254740993` EGP renders exactly `90,071,992,547,409.93 EGP`; `12345` KWD renders `12.345 KWD`. No floating-point arithmetic, currency conversion, totals, settlement inference or financial mutations were added.

## G. Privacy and Security

Donor reads reuse `serverApiClient`, existing HttpOnly server session, DAL permission checks, strict typed response schemas and `cache: 'no-store'`. Every new upstream operation is fixed and GET-only with exact 200 acknowledgement. Unknown response fields and upstream paginator links are stripped. No Sanctum token or raw donor response is passed to a Client Component. Shared UI elements receive rendered content; no donor-specific client data model exists. Server and error UI emit no donor-body/error telemetry.

The donor layout explicitly uses `force-dynamic`, `revalidate=0` and robots noindex/nofollow/noarchive metadata. Donor-path responses receive private/no-store/max-age=0, no-referrer and X-Robots-Tag headers through the existing proxy. Browser assertions verify actual response headers. Missing-cookie login redirects discard the donor search query, preventing unnecessary duplication of the name into the login callback. Prefetch is disabled on the feature's links. No localStorage/sessionStorage, analytics, public profile or unauthenticated donor JSON route was added. The nested error boundary ignores raw errors and offers a generic retry.

**Infrastructure logging implications:** Laravel's supported GET name search necessarily appears in the dashboard and upstream request query and browser history. no-store/no-referrer does not remove existing access logs, browser history or screenshots. Before production acceptance, review reverse-proxy/CDN/APM/Laravel access-log query redaction, retention and staff access, disable body capture for these endpoints, and ensure dashboard session replay/analytics do not capture private pages. No production logging or reverse-proxy configuration was changed in this phase. No live PII was used for QA.

## H. Files Changed

Added/completed under `src/features/donations/donors/`:

- `donors.contracts.ts`: verified donor/history schemas, minimized paginator metadata, bounded query parser, ids and internal pagination URLs.
- `donors.repository.ts`: fixed authenticated GET/no-store/exact-200 operations and matching donor identifier validation.
- `donors.server.ts`: independent guards before reads, session and normalized route handling, donor-context sequencing.
- `donors-views.tsx`, `donors.module.css`: shared Arabic RTL list/filter/detail/history UI, responsive tables/cards and pagination.
- `donors.test.tsx`, `donors.server.test.tsx`: 77 focused contract/repository/view/privacy/permission/server/page tests.

Added/completed protected routes under `src/app/(protected)/dashboard/donations/donors/`: `page.tsx`, `[id]/page.tsx`, `[id]/contributions/page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`.

Integration changes: `src/core/authorization/dashboard-access.ts`, `src/core/authorization/dashboard-modules.ts`, `src/shared/components/layout/dashboard-navigation.ts`, `src/shared/components/layout/dashboard-breadcrumbs.ts`, and `src/proxy.ts`.

Evidence: this report and `docs/phase-03c1/` browser harness/results, 42 screenshots, baseline/final JSON test reports, comparison script and compact `test-results.json`. `failed-browser-run.json` is retained historical evidence of the interrupted run; the final `browser-results.json` supersedes it. The harness now models session expiry consistently at the session endpoint; the server suites separately verify donor and history API 401 handling after a permitted context read.

Backend and public frontend git status are clean. Project media/Gallery, Payments, schema, production configuration, actual environment files, package manifest and lockfile were not changed. Earlier uncommitted edits elsewhere in the dashboard were preserved.

## I. Tests

| Executed check | Result |
| --- | --- |
| Focused donor suites | **77 passed**, 2 files |
| Donations + auth + authorization + layout regression | **682 passed**, 30 files |
| Full `npm test` JSON run | **1,494 passed**, 0 failed, 205 files |
| Original baseline name/status comparison | **1,417 retained and passing**, 203 files; no missing/failing original names |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS, 0 errors; same three inherited warnings |
| `npm run build` | PASS; donor pages dynamically rendered |
| `git diff --check` | PASS |
| Synthetic Chrome browser review | PASS at 1440×1000 and 390×844 |

Warnings remain the existing gallery mapper and join-applications unused variables, plus tourism image warning. No test/rule was disabled or loosened to obtain green results. Regression suites include project CRUD/lifecycle/media, categories, all Donations permission metadata, exact monetary formatting, existing session and shared navigation. Full suite covers the remaining CMS modules. Backend feature tests were inspected, not executed against a database.

Coverage includes actual resource envelopes and nulls; invalid contact/consent/date/id/meta values; known privacy values; long Arabic names; name-only bounded/conflicting filters; pagination; upstream 401/403/404/422/503/network errors; unsafe numeric financial payloads; exact large strings and multiple currencies; general and nullable-project history; no invented record links; independent view/manage permissions; ordinary admin and delegated actors; guards before any fetch; context failure preventing history; noindex/no-store/no-referrer and no private app storage or mutation APIs.

Raw evidence: [test-results.json](phase-03c1/test-results.json), [full-tests.json](phase-03c1/full-tests.json), [baseline-tests.json](phase-03c1/baseline-tests.json). Reproduce comparison with `node docs/phase-03c1/compare-tests.mjs` after generating those two test snapshots.

## J. Browser Review

Production Next on loopback **3325**, isolated synthetic API on **3324**, external temporary Playwright and local headless Chrome. All fixture records are synthetic. Every upstream request is asserted GET; donor calls must match the fixed directory/detail/history paths. No request reached Laravel. Owned Chrome and server processes were stopped by the harness.

Both viewports exercised admin directory; name search; privacy filter; keyboard directory pagination; private donor details; nullable contact/consent; empty history; EGP/KWD/JPY records and exact large amounts; general donation; scoped history pagination; donor-only, history-only, manage-only, both-grant and denied actors; missing/expired session; missing/invalid donor; empty/out-of-range/conflicting query; backend 401/403/503 and malformed resources. Unauthorized actors produced no donor API reads. Links contain no fabricated contribution identifier, contact information or receipt destination. Directory output excludes email/phone. Private headers, robots metadata, absence of private app storage, no document overflow and no page errors were asserted.

All **42 screenshot filenames** and sanitized fixture request records are in [browser-results.json](phase-03c1/browser-results.json). Representative captures:

- [Desktop directory](phase-03c1/1440-admin-directory.png)
- [Name search](phase-03c1/390-name-search.png)
- [Privacy filter](phase-03c1/1440-privacy-filter.png)
- [Keyboard pagination](phase-03c1/390-directory-page2.png)
- [Mobile private detail](phase-03c1/390-donor-detail.png)
- [Consent](phase-03c1/390-consent.png)
- [Nullable contacts](phase-03c1/390-null-contact.png)
- [Mixed-currency history](phase-03c1/1440-mixed-history.png)
- [Mobile general contribution](phase-03c1/390-general-contribution.png)
- [Empty history](phase-03c1/390-empty-history.png)
- [Donor-view only](phase-03c1/1440-donor-view-only.png)
- [Both delegated grants](phase-03c1/390-delegated-history.png)
- [Missing donor](phase-03c1/390-missing-donor.png)
- [Unavailable backend](phase-03c1/390-unavailable.png)

Visually reviewed desktop directory, mobile donor detail and mobile contribution cards. Shared-shell internal scrolling means captures show the visible pane; consent/general-record captures scroll to those sections. Browser viewport checks do not certify physical devices or exhaustive accessibility.

Reproduce after `npm run build`: set process-local `PLAYWRIGHT_MODULE` to an installed external Playwright entry point, then run `node docs/phase-03c1/browser-review.mjs`. Optional `CHROME_PATH` overrides Windows Chrome. Ports 3324/3325 must be free. No application dependency or production setting is added.

## K. Missing Backend Contracts

These are proposals only; no endpoint, permission grant or migration was added.

| Gap | Minimal future contract and acceptance criteria |
| --- | --- |
| Navigable scoped record detail | Add a canonical safe donation `id` to the Admin contribution-list resource, serialized as a decimal string if it may exceed JS safe integers, or explicitly establish a uuid route binding and return that uuid. Prefer an Admin-specific resource so a new locator is not accidentally exposed through the shared public/donor resource. Keep reference separate. Prove same-donor navigation succeeds, cross-donor lookup remains 404, missing/invalid locator fails closed and no identifier confers authority. |
| Global Admin donation list | Explicit GET `/api/admin/donations` proposal, Sanctum + active actor + `donations.donations.view`, resource paginator with bounded page/per_page and deterministic created_at/id order. Define exact status/date/currency/project-id/donor-id/reference filters with validation, not arbitrary sort/SQL fields. Test delegated/admin/denied actors, scope and empty pages. No global endpoint exists in the inspected registrations today. |
| Donor-scoped detail response | Version/document an Admin resource containing the safe locator, reference, exact string minor units, currency, donation status, reservation state, nullable project and created date. Specify whether payment/settlement summaries are available and separately authorized. Keep raw provider payloads, capabilities, billing secrets and donor contacts outside this contract. Existing scoped show returns the same limited HistoryResource. |
| Admin receipt metadata/list | Define an explicit Admin receipt metadata contract and a separately approved read permission. The existing twelve Donations permissions contain no dedicated receipt authority. Specify receipt identifier/number, donation locator, generation/issued status and availability; avoid file paths, document bytes, guest credentials and recovery secrets. Validate pagination, scope and minimal response fields, no-store and denied actors. |
| Admin receipt download, only if approved | Require an explicit Admin endpoint/policy and approved download authority. Check current actor, receipt/donation scope, eligibility, ready/issued state, configured private disk, file existence and hash, and record audit before a private no-store PDF response. Test unauthorized and cross-scope requests, missing/corrupt files, unavailable generation/storage and audit failure. Do not mint or consume donor guest capabilities as an admin workaround. |
| Project/donor filters and states | Prove existence/scoping of validated project/donor filters; never infer an id from reference or list position. Define donation, payment, reservation, allocation and settlement states independently. Expose no revenue/settlement totals without a dedicated precise contract; preserve each record's currency and use decimal-string minor units. |
| Privacy and audit | Decide necessity of donor identity/contact summaries separately from financial-record view. Require explicit donor-view before PII enrichment. Define authorized access/download audit with actor/resource/action/outcome and retention, excluding names/contact/search values/raw bodies/tokens. Verify redaction at application, proxy and telemetry layers. |

Existing public receipt download is **not** Admin authority. `DonationReceiptDownloadController` checks matching authenticated donor/user or a browser-scoped guest capability. `DonationReceiptDownloadService` verifies ready/issued receipt, ledger eligibility, configured private disk/file/hash and writes its download audit; failures can be 401/404/503. Recovery/exchange are separate public capability workflows. This implementation calls none of them.

## L. Phase 03C-2 Readiness

Start backend-first: approve the precise global Admin list/detail resource, safe locator and read permissions; define project/donor filters and independent financial states; approve receipt metadata and any download policy separately. Implement backend authorization/IDOR/privacy/precision/audit tests and document envelopes/errors before dashboard wiring. Then add read-only global navigation and scoped record detail using those verified contracts. Receipt administration should remain absent until its explicit authority and private storage/audit acceptance are proven.

Use isolated staging with synthetic records to verify real authenticated Laravel responses, database pagination and ordering, expiry/403 behavior, large integer serialization, logging redaction and any eventual receipt checks. Do not use live customer records for QA or claim production acceptance from local fixtures.

## M. Final Verdict

**COMPLETE for implemented local/synthetic acceptance.** Authenticated donor directory, read-only donor detail/consent and donor-scoped history are integrated with independent permissions, exact money formatting, responsive Arabic UI and private uncached rendering. All original 1,417 tests plus 77 donor tests pass, along with build/typecheck/lint and desktop/mobile synthetic QA.

**NOT VERIFIED:** live Laravel authenticated requests, real database concurrency/pagination under writes, production logging/redaction/caching, physical devices, exhaustive accessibility or deployment. Numeric amounts larger than JS safe integers require backend decimal-string serialization; the dashboard rejects unsafe numeric responses. Guest/account classification and consent-row provenance remain unavailable in the current resource. No backend/public frontend/financial mutation, customer-record access, commit or deployment occurred.
