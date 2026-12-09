# Phase 03A — Donations Admin foundation and overview

Date: 2026-10-24 (Africa/Cairo). Scope: `cms-dashboard` only. No commit or deployment.

Historical Phase 03A findings are retained below. Permission alignment and the ten inherited shared test failures were subsequently resolved in [Phase 03A-F1](PHASE_03A_F1_REPORT.md), whose local release gates pass.

## A. Initial dashboard architecture

- Next.js 16.2.12, React 19.2.4, TypeScript with exact optional properties, App Router, Zod 4, CSS modules and shared design-system CSS. npm lockfile and Vitest 4; no component testing or browser package was installed into the application.
- Read `AGENTS.md`, `CLAUDE.md`, package scripts, auth/DAL/client/navigation/layout implementations, and installed Next guides for Server Components and asynchronous page search parameters before implementation. Read public frontend instructions and Phase 02F-1 evidence for context. No additional backend AGENTS.md or ancestor AGENTS.md was found.
- Protected routes are under `src/app/(protected)/dashboard`. The existing protected layout supplies `AdminShell`, sidebar, mobile navigation, account controls and session validator. `/dashboard/donations` had no existing route conflict.
- Laravel `/dashboard/login` and `/dashboard/me` establish/validate an active dashboard actor. The existing `cms_session` HttpOnly cookie stores the Sanctum token. Tokens stay on the server; the shell receives an `AdminSummary`. `proxy.ts` checks cookie presence, then DAL and Laravel establish authority. No separate login/session mechanism was added.
- `serverApiClient` normalizes `BACKEND_API_URL` to the Laravel `/api` base, attaches explicit server authorization, validates Zod responses, applies timeout/error normalization, and supports `no-store`. This is a fetch client rather than Axios interceptors. The new repository uses this exact client.
- Central route access and sidebar visibility derive from `dashboardModules`, `dashboardPermissions`, and `hasDashboardPermission`. Backend `User::hasDashboardPermission` grants active `admin` actors ordinary permissions and checks explicit stored grants for editor/author/reviewer. `super_admin` is not accepted by the existing dashboard auth adapter or used as a new bypass.
- Existing list views use semantic tables with shared `ui-responsive-table-wrap`/`ui-responsive-table` classes and `data-label` cells; there is no generic shared data-table component. Shared CSS turns rows into cards at narrow container widths. Pagination is represented by GET query URLs. New screens reuse `PageContainer`, `HeroSection`, `Card`, `FilterPanel`, `Select`, `Input`, `Button`, `ErrorState`, `EmptyState`, and `PageSkeleton`.
- Arabic copy is code-based (`dashboardCopy`, module-local labels), with a direction provider and RTL layout; no translation service was introduced. Existing colors, typography and responsive table rules are retained. Acceptance dates use Africa/Cairo; currency strings use isolated LTR digits.

## B. Verified Admin API matrix

Source authority: current `DwamCMS/routes/api.php` lines 93–110; Donations controllers, resources, requests, models and services; `DashboardPermissionCatalog`, `CheckDashboardActor`, `CheckDashboardPermission`, and `User`. Read D3/D4 Admin/project coverage reports and D6 Admin reconciliation report. No D8 report exists in this checkout. Historical report PASS statements are not new backend test executions.

All paths below include `/api`. Every Admin row requires `auth:sanctum`, an active `dashboard.actor`, and its listed `dashboard.permission`. Lists use Laravel `page` resolution. **R** = resource paginator `{data: [...], links: {first,last,prev,next}, meta: {current_page,from,last_page,links,path,per_page,to,total}}`; **P** = raw model paginator `{data:[...],current_page,first_page_url,from,last_page,last_page_url,links,next_page_url,path,per_page,prev_page_url,to,total}`. The dashboard validates only the consumed R fields; it constructs internal pagination links rather than trusting upstream URLs.

Common errors: 401 unauthenticated/expired token; 403 inactive, non-dashboard actor or missing permission; 404 missing route-model binding on details; possible upstream 5xx. The shared client additionally reports network/timeout/invalid-response errors. A 422 is only a guaranteed validation contract where a FormRequest/service rule actually exists.

| Endpoint | Method | Permission | Query | Response / pagination | Additional errors | Dashboard use |
| --- | --- | --- | --- | --- | --- | --- |
| `/admin/donation-projects` | GET | `donations.projects.view` | `page`; `per_page` default 15 clamped 1–100; exact `status`, `country_code`, `donation_project_category_id`; `sort` default `created_at`; `direction=asc` otherwise desc | R with `DonationProjectResource` | Controller does not validate arbitrary sort/status/country/category inputs; invalid SQL sort can fail upstream | Implemented list; unfiltered and published totals from `meta.total` |
| `/admin/donation-projects/{project}` | GET | `donations.projects.view` | none | `{data: ProjectResource}` | 404 | Verified, reserved for later detail screen |
| `/admin/donation-project-categories` | GET | `donations.categories.view` | `page`, `per_page` default 15 clamped 1–100 | P, ordered by name | — | Verified; not requested by project-only viewers |
| `/admin/donation-project-categories/{category}` | GET | `donations.categories.view` | none | raw category model | 404 | Later category detail |
| `/admin/donors` | GET | `donations.donors.view` | `page`, clamped `per_page`; `privacy_state`, name `search` | R with `DonorResource`, descending id | — | Later donor screen; not used |
| `/admin/donors/{donor}` | GET | `donations.donors.view` | none | `{data: DonorResource}` | 404 | Later donor screen; not used |
| `/admin/donors/{donor}/contributions` | GET | `donations.donations.view` | `page`, clamped `per_page`; created_at/id descending | R with `DonationHistoryResource` | 404 donor | Donor-scoped records only; not a global donation-list contract |
| `/admin/donors/{donor}/contributions/{donation}` | GET | `donations.donations.view` | none | `{data: DonationHistoryResource}` | 404 including donation belonging to another donor | Later record detail; not used |
| `/admin/donation-projects/{project}/updates` | GET | `donations.updates.view` | `page`, clamped `per_page`; occurred_at/id descending | R with `DonationProjectUpdateResource` and loaded media | 404 project | Later update screen |
| `/admin/donation-projects/{project}/updates/{update}` | GET | `donations.updates.view` | none | `{data: UpdateResource}` | 404 including cross-project update | Later update detail |
| `/admin/donation-reconciliation-cases` | GET | `donations.reconciliation.view` | `state=open\|resolved`, existing `project_id`, `donation_reference` matching `DON-[A-Z0-9]+` max 64, `date_from/date_to` YYYY-MM-DD (ordered, max 366 days), `page>=1`, `per_page` 1–100 | R with safe reconciliation resource; `Cache-Control: no-store` | 422 | Later read-only investigation; not statistics |
| `/admin/donation-reconciliation-cases/{reconciliationException}` | GET | `donations.reconciliation.view` | numeric id | `{data: safe reconciliation resource}`, no-store; up to 50 resolution summaries when table exists, truncation/status indicators | 404 | Later investigation, not allocation/revenue evidence |

Project resource fields verified: `id`, `uuid`, `reference`, `title`, `short_description`, `description`, `country_code`, `beneficiary_count`, loaded `category:{id,name,slug}` (nullable fields when no category), `currency`, `target_amount_minor`, `collected_amount_minor`, `remaining_amount_minor`, `progress_percent`, Admin-only `status`, `financial_status`, `cover_image`, `gallery_images`, `videos`, `acceptance_starts_at`, `acceptance_ends_at`. **No `created_at`, reserved counter, gross total, confirmed refund total or net refund-adjusted field is serialized.** The resource's remaining amount subtracts both collections and reservations; it cannot be presented as revenue.

Donation history resource: `reference`, `amount_minor`, `currency`, `status`, `reservation_state`, `created_at`, `is_public_anonymous`, project reference/title or null, and `is_general`. Donor detail includes private contact fields and consent preferences; this phase does not fetch them. Update resources include title/body/type, occurred/published dates, Admin publication state and media. Reconciliation resources intentionally conceal donor PII, raw provider payloads, billing data, capabilities and credentials; trusted Payment receipt does not imply Donations allocation.

There is **no dedicated Donations statistics/reporting endpoint, global Admin donation list, project deletion route, or project reserved/refund/gross/net reporting API** in these registrations. General CMS reports and public `/site/statistics` are not substitutes. Public project routes are never called by the implementation.

## C. Implemented navigation

`التبرعات` uses the existing module registry and permission-aware navigation, with `نظرة عامة` → `/dashboard/donations` and `المشاريع` → `/dashboard/donations/projects`. Added the actual `donations.projects.view` key to the typed permission catalog. Admin behavior follows the backend's ordinary admin permission rule; other existing dashboard roles need the actual grant. No role receives a new grant automatically. Project route inherits the registered Donations permission; each server page also calls `requireDashboardPermission` before data reads.

Categories, donation records, financial reports and CRUD destinations are future navigation plans only; no dummy/disabled links were added. Existing navigation and breadcrumbs remain intact, with an Arabic projects breadcrumb added. The supervisor test expectation now accounts for the newly integrated permission; role presets for non-admins are unchanged.

## D. Overview

Two independent authenticated `GET /admin/donation-projects` requests: `{per_page:1}` and `{per_page:1,status:'published'}`. Only their `meta.total` values are shown as total projects and published projects. These are paginator counts, not a fabricated statistics API or page-length counters. They are separate reads and need not form an atomic snapshot under concurrent backend changes.

Zero counts have a real empty state. If a request fails, its count is unavailable rather than silently zero. No donations, collected/gross/net/refund/reserved totals, payment-state chart or cross-currency aggregate is invented. Reservations are never called revenue.

## E. Project listing

Displays backend reference and long title together; category and country together; lifecycle status; target and collected amounts, each with its currency; backend funding percentage; acceptance start/end with Cairo time. Related fields share cells to leave space for titles and large amounts. No unsupported creation date is shown.

Actual exact-match filters: status, two-letter country code, numeric category id. A category id input avoids an additional categories permission/API dependency. Page size and previous/next links use actual paginator metadata. Applying filters resets the page. Unsupported search, currency filters, financial-state filters and arbitrary sort are not forwarded. Query values are allowlisted and bounded; upstream pagination URLs are not followed.

Loading/error boundaries cover the module subtree. Missing session redirects through the existing login flow. Backend 401 redirects to `/login`, 403 to `/dashboard/no-access`. Upstream unavailable/invalid responses use shared error UI. Empty filtered and out-of-range pages retain pagination/reset controls. No create, edit, publish, delete, refund, payment, reconciliation-decision or receipt action is present.

## F. Security and financial precision

- Only authenticated server-side GET requests to `/admin/donation-projects`. `no-store`; no BFF mutation route, Server Action, credentials in URLs, hardcoded real token, auth-header logging or browser serialization of session data.
- Frontend guards improve visibility; Laravel actor/permission middleware remains authoritative. Guard failure precedes all Donations reads. Browser denied-actor checks confirmed no project request and no Donations navigation.
- Financial values are formatted using `BigInt` division/remainder, with grouping and isolated LTR currency strings. Precision deliberately mirrors `DonationProjectService::minor`: JPY 0, KWD/BHD 3, other configured currencies 2. No conversion and no mixed totals.
- Safe integer JSON numbers and canonical nonnegative integer strings are accepted. Already-rounded unsafe JSON numbers are rejected by response validation; frontend cannot reconstruct lost precision. For values beyond JavaScript's safe range, Laravel must serialize integers as decimal strings for display. The UI never rounds such data into an apparently valid amount.
- `collected_amount_minor` is labeled **المبلغ المحصل**, not net revenue: inspected settlement code credits the project counter, but no refund-adjusted net contract was found. Gross/refunds/net/reserved remain omitted.
- Existing strict auth parsing recognizes the newly registered project-view permission. Other unimplemented Donations permission keys remain outside the dashboard's canonical typed catalog, as do other backend-only modules. Accounts carrying those additional unrecognized grants can fail the existing auth response validation; align their typed metadata/auth contracts before broader Phase 03B rollout. No unsupported financial permission or implicit grant was introduced to work around this limitation.

Backend and public frontend were read only and are clean at final status inspection. No schema, payments module, production configuration, environment file, backend process, migrations, seeders, queue jobs or provider requests were changed/executed. Fixture tokens exist only in test/QA files.

## G. Files changed

Modified:

- `src/core/authorization/dashboard-modules.ts`
- `src/features/auth/domain/auth.contracts.ts`
- `src/features/supervisors/supervisors.contracts.test.ts`
- `src/shared/components/layout/dashboard-breadcrumbs.ts`
- `src/shared/components/layout/dashboard-navigation.ts`

Added:

- `src/app/(protected)/dashboard/donations/page.tsx`
- `src/app/(protected)/dashboard/donations/projects/page.tsx`
- `src/app/(protected)/dashboard/donations/loading.tsx`
- `src/app/(protected)/dashboard/donations/error.tsx`
- `src/features/donations/domain/donations.contracts.ts`
- `src/features/donations/infrastructure/donations.query.ts`
- `src/features/donations/infrastructure/donations.repository.ts`
- `src/features/donations/application/donations.service.ts`
- `src/features/donations/presentation/donations-views.tsx`
- `src/features/donations/presentation/donations-project-filters.tsx`
- `src/features/donations/presentation/donations.format.ts`
- `src/features/donations/presentation/donations.module.css`
- `src/features/donations/donations.test.tsx`
- `src/features/donations/donations.routes.test.tsx`
- This report; `docs/phase-03a/browser-review.mjs`, `browser-results.json`, `regression-results.json`, and ten screenshots listed below.

No manifest, lockfile or shared UI primitive changed. `npm ci` restored dependencies locally. Playwright was installed into a temporary directory outside the repository for QA; it is not an application dependency.

## H. Tests and quality gates

| Check | Actual result |
| --- | --- |
| `npm test -- src/features/donations` | PASS: 2 files, 39 tests |
| `npm run typecheck` | PASS; production build also typechecked |
| `npm run lint` | PASS, 0 errors; 3 existing warnings in gallery-media.mapper, join-applications-bff.core and tourism-admin-view |
| `npm run build` | PASS; both new dynamic routes included |
| Full `npm test` | 1047 passed / 10 failed, 196 files; failures are pre-existing |
| Untouched HEAD comparison | 1008 passed / same 10 failed, 194 files; no new failing test names |
| `git diff --check` | PASS |
| Local Chrome browser integration | PASS with isolated synthetic upstream, desktop/mobile |

Baseline was produced with `git archive HEAD` into a temporary directory, sharing installed dependencies through a junction. Original worktree was not reset or changed. Commit/counts and exact failure names are retained in [regression-results.json](phase-03a/regression-results.json). Existing failures cover the Windows path handling in responsive table checks, supervisor integrated-permission expectations, Pages inventory/editor expectations, reports/dashboard Arabic labels, and tourism assertions. They were not repaired as unrelated business-module work. The updated supervisor expectation includes only the new integrated permission; its other pre-existing mismatch remains visible.

Focused tests cover navigation/admin/delegated/no-grant visibility, existing navigation isolation, existing login/me parsing with the viewer grant, authenticated Admin GET/no-store/token handling, no-session/no-request, upstream 401/403/503/network failures, malformed/unsafe money responses, overview valid/empty/partial/unavailable data, no invented or mixed-currency totals, table fields/empty pages, filtering/pagination, exact minor units including 64-bit decimal strings, no runtime write entry points, server guards before reads and route redirects. Existing auth/client/route/navigation tests passed in the full run.

## I. Browser review

Executed headless local Chrome using Playwright, production Next on loopback port 3316 and a Node synthetic read-only upstream on 3317. Requests never reached Laravel. Browser viewport sizes were 1440×1000 and 390×844; these are desktop browser viewport checks, not physical device certification. Browser page errors and document overflow assertions passed. No real financial mutations were attempted. Owned QA servers/browser were stopped by the runner.

Verified both overview and projects, Arabic sidebar integration, mobile row-card layout, long project title, separated EGP/KWD values, an exact 64-bit string amount, next-page request, GET filters resetting page, empty/unavailable screens, upstream 403 redirect, and permission-denied menu/no-read behavior. Representative desktop/project/mobile funding screenshots were visually inspected. The list groups related columns to improve available width. The shared shell uses an internal scrolling pane, so a full-document screenshot captures that pane's visible region; the additional funding capture shows scrolled mobile rows.

Screenshots (all synthetic data):

- [Desktop overview](phase-03a/desktop-overview.png)
- [Desktop projects and sidebar](phase-03a/desktop-projects.png)
- [Mobile overview](phase-03a/mobile-overview.png)
- [Mobile projects](phase-03a/mobile-projects.png)
- [Mobile project funding](phase-03a/mobile-project-funding.png)
- [Empty overview](phase-03a/empty-overview.png)
- [Empty projects](phase-03a/empty-projects.png)
- [Unavailable overview](phase-03a/unavailable-overview.png)
- [Unavailable projects](phase-03a/unavailable-projects.png)
- [Forbidden](phase-03a/forbidden.png)

Machine-readable requests/observations: [browser-results.json](phase-03a/browser-results.json). Reproduce after `npm run build` with `PLAYWRIGHT_MODULE` pointing at an installed Playwright package and `node docs/phase-03a/browser-review.mjs`; `CHROME_PATH` overrides the default Windows Chrome path. Requires free loopback ports 3316/3317.

**NOT VERIFIED:** authenticated integration against a running Laravel deployment, real financial records/refund semantics, physical devices, exhaustive accessibility review, live-role combinations carrying other backend-only permissions, and production infrastructure. Backend tests were inspected, not executed.

## J. Remaining contracts

Missing overview financial statistics and global donation records remain backend work. No funds should be aggregated from a page of projects. A future reporting contract must explicitly distinguish gross confirmed collections, confirmed refunds, net collections and reservations per currency and define precision/large-number serialization. Project creation timestamps need an additive resource field if later required. Category navigation, record screens and financial reports have no links until implemented.

The project controller accepts `sort` without an allowlist; only its public counterpart has a sort allowlist. A historical test expects malformed Admin sort to succeed, but current controller/model source does not establish that guarantee. This phase exposes no sorting and sends no `sort`/`direction` query. Backend correction is outside scope.

## K. Phase 03B readiness — verified write contracts, not implemented/called

All following paths are `/api/admin/...`, require Sanctum and dashboard actor middleware, and **are documentation only**. Read/view and manage are distinct grants; manage does not imply view in backend permission checks. Category dropdowns therefore need `donations.categories.view` independently of project manage.

| Endpoint | Method / permission | Body / result |
| --- | --- | --- |
| `donation-projects` | POST / `donations.projects.manage` | Create project, 201 `{data: ProjectResource}` |
| `donation-projects/{project}` | PATCH / `donations.projects.manage` | Partial project update, 200 `{data: ProjectResource}` |
| `donation-projects/{project}/publish`, `/pause`, `/resume`, `/close`, `/archive` | POST / `donations.projects.manage` | No authored financial body; resource result; invalid transitions 422, missing project 404 |
| `donation-project-categories` | POST / `donations.categories.manage` | Required name/slug, optional description/is_active; raw model, 201 |
| `donation-project-categories/{category}` | PATCH / `donations.categories.manage` | Optional name/slug/description/is_active; raw model, 200 |
| `donation-project-categories/{category}` | DELETE / `donations.categories.manage` | 204; referenced categories 422; missing 404 |
| `donation-projects/{project}/media` | POST / `donations.projects.manage` | `gallery_media_id` existing integer; `role=cover\|gallery\|video`; nullable caption max 255; 201 `{data: MediaResource}` |
| `donation-projects/{project}/media/reorder` | PUT / `donations.projects.manage` | `items` nonempty array; distinct integer `id` and distinct nonnegative integer `sort_order`; image items must belong to project; resource collection |
| `donation-projects/{project}/media/{media}/cover` | PUT / `donations.projects.manage` | No body; existing project image only; `{data: MediaResource}` |
| `donation-projects/{project}/media/{media}` | DELETE / `donations.projects.manage` | 204; wrong parent 422; binding miss 404 |

Project create fields: required unique `reference` string max 64, `title` max 255, and positive decimal **string** `target_amount` max 32 characters. Nullable `short_description` max 255, `description`, two-letter ISO `country_code`, integer `beneficiary_count>=0`, existing active `donation_project_category_id`, `acceptance_starts_at`, and `acceptance_ends_at` after start. Patch uses `sometimes` for reference/title/target validation, but the service update whitelist does **not** apply reference changes: do not offer reference editing without contract correction. Currency comes from backend configuration, not request input. Financial counters are excluded from the update whitelist. Target becomes immutable after donations/reservations exist. Inactive categories cannot be newly selected; existing historical assignment can remain when omitted. Invalid inputs return 422 with Laravel validation errors.

Lifecycle: draft→published/archived; published→paused/closed; paused→published/closed; closed→archived; archived terminal. Publishing requires both dates, correct ordering and an end in the future. Closing/archiving rejects unresolved active/reconciliation-review reservations. No project DELETE route exists.

Category name/slug max 255; slug unique (update excludes current id); description nullable string; active boolean. Categories expose raw model data including id/uuid/name/slug/description/is_active/timestamps, rather than a resource envelope. Do not assume all module APIs share envelopes.

Media uses existing gallery assets, not a file upload to the project endpoint. Service requires approved image/video MIME, public-disk file existence, correct asset type and ownership or `gallery.manage`; duplicate attachment is 422. Cover is represented by image sort order zero. Media resource: id/uuid/type/url/mime_type/caption/sort_order. Existing gallery routes are GET/POST `/admin/gallery-media`, GET `/{galleryMedia}/file`, DELETE `/{galleryMedia}`, guarded by `gallery.manage`; reuse existing gallery feature rather than create an uploader. Project media detach does not authorize arbitrary gallery asset deletion.

Before 03B: align additional real Donations permission types and metadata with strict existing auth/supervisor validation, verify actual mixed-grant actor responses, fix the unrelated shared test baseline, resolve Admin sort/reference-update discrepancies, and perform isolated backend lifecycle/media HTTP checks. No refund or financial action belongs in the V1 dashboard.

## L. Final verdict

**NEEDS FIX for an entirely green shared-dashboard release gate:** the same 10 test failures occur on untouched HEAD, and real Laravel deployment integration is not verified. **Phase 03A implementation is complete within the verified read-only contract:** two guarded pages, existing navigation/session/client/UI, supported counts/list/filter/pagination, 39 passing focused tests, passing production build/typecheck/lint, and successful synthetic desktop/mobile browser review. Unsupported metrics are omitted and documented. The shared failures and wider backend-only permission alignment are explicitly carried forward; no broader business-module fixes, financial writes, backend/public changes, commit or deployment were made.
