# Phase 03B-2 — Donations Project Creation, Editing & Lifecycle Management

Date: 2026-10-24 (Africa/Cairo). Scope: `cms-dashboard` only. Verdict: **COMPLETE for local implementation and isolated synthetic acceptance**. Live Laravel acceptance is unverified. Creation and target changes deliberately fail closed without verified server currency configuration.

## A. Initial state

Preserved all existing uncommitted Phase 03A, 03A-F1 and 03B-1 work. The previous baseline was **1,178 passing tests in 199 files**. Comparison with its saved full Vitest result confirms every original test name remains present and passing. No reset, branch switch, commit or deployment occurred.

Read `AGENTS.md`, `CLAUDE.md`, previous phase reports, existing Donations/category/auth/authorization/navigation/client/form/dialog implementations and installed Next.js 16 Route Handler guidance. Backend inspection was read-only: actual routes, project controller/resource/model/service, category contracts, permissions, configuration, migrations and project/lifecycle/media test and service sources. No Laravel process, database operation, migration, seeder, queue or provider request was executed.

The existing server session, Sanctum token handling, current-actor lookup, permission helper, protected layout, BFF same-origin checks, server API client, shared UI and responsive table remain the foundation. No separate authentication or mutation architecture was added.

## B. Verified backend project contract

All endpoints below are `/api/admin/...`, require Sanctum, an active dashboard actor and the exact listed permission. View and manage are independent. The actual controller uses inline validation; there is no separate project FormRequest in this checkout.

| Endpoint | Method / permission | Contract |
| --- | --- | --- |
| `donation-projects` | GET / `donations.projects.view` | Existing resource paginator; supported exact status/country/category filters and page/per_page retained |
| `donation-projects/{project}` | GET / `donations.projects.view` | 200 `{data: ProjectResource}` |
| `donation-projects` | POST / `donations.projects.manage` | 201 `{data: ProjectResource}`, server-created draft |
| `donation-projects/{project}` | PATCH / `donations.projects.manage` | 200 resource, supported partial content/target fields |
| `donation-projects/{project}/publish`, `/pause`, `/resume`, `/close`, `/archive` | POST / `donations.projects.manage` | 200 resource; no authored financial or lifecycle-state body |

Create requires unique reference (64 characters maximum), title (255), and positive decimal **string** `target_amount` (32 characters maximum). Optional fields are nullable short description (255), full description, ISO alpha-2 country, nonnegative integer beneficiary count, category id, and acceptance start/end. A supplied category must exist and be active. Currency is backend configuration, excluded from request input. Financial counters, status, identifiers and timestamps outside the supported acceptance fields are excluded from write DTOs.

PATCH permits the supported partial values. Although controller validation accepts reference, the service whitelist ignores it: reference editing is not offered or submitted. A supplied target is rejected after **any donation or reservation record** exists, including an unchanged supplied target. Unchanged targets are therefore omitted. A supplied category is checked for active status; unchanged historical assignments are omitted rather than cleared or resubmitted.

The service converts targets using its current configured currency: JPY precision 0, KWD/BHD 3, others 2. Canonical decimal syntax forbids exponent notation, signs, leading zeroes and excess fractional precision. Its whole-part check limits length to 16 digits and value to `9223372036854775`. Frontend BigInt checks additionally reject a computed minor value beyond signed 64-bit `9223372036854775807`; no floating-point money conversion occurs. Configuration's separate donation-payment maximum is not assumed to be a project-target rule.

Detail resource fields include identity/reference/title, descriptions, country/beneficiaries, loaded category, currency, target/collected/remaining minor amounts, progress, Admin lifecycle status, financial status, media and acceptance dates. Remaining capacity subtracts both collected and reserved amounts. There is no serialized reserved counter, creation date, gross/refund/net total or project deletion contract.

**Creation response nuance:** the service returns an inserted Eloquent model without refreshing database-default collection counters. The creation adapter validates the returned project identity, content, draft state, currency and exact target, and omits financial-counter/progress fields from the creation acknowledgement. It never invents zero collections. An authorized subsequent detail GET loads actual financial values. The full detail/update/lifecycle adapters require their financial fields.

Errors handled include 401, 403, missing project 404, validation/transition/reservation 422, possible conflict 409, network/timeout/5xx and malformed success responses. A 409 is handled defensively; no dedicated 409 contract was found. No public project endpoint is used.

## C. Project creation

Implemented `/dashboard/donations/projects/new`, guarded by manage. Shared Arabic controls cover reference, title, descriptions, country, beneficiaries, optional category, target and acceptance dates. Required markers, field errors, focused error summaries, pending controls, a synchronous duplicate-submit lock, retained recoverable input and confirmed success are implemented. Descriptions are plain text; no unsafe HTML renderer was introduced.

No Admin settings endpoint establishes current Donations currency. Backend source has an EGP fallback, but source defaults do not verify a connected deployment's effective configuration. Added optional server-only **`DONATIONS_PROJECT_CURRENCY`**, with no default, plus documentation in `.env.example`. It must be set only after verifying the connected Laravel deployment's effective `donations.currency`; no actual environment or production configuration was changed. Unconfigured creation is disabled and a direct BFF POST fails with 503 **before an upstream mutation**. Content editing remains available. The synthetic harness sets EGP only for its own in-memory backend process.

The strict BFF DTO rejects currency, minor counters, lifecycle state and unrelated fields. The repository requires actual upstream **201**, validated resource acknowledgement, draft state and an exact matching currency/target. A small optional `expectedStatus` extension to the existing API client enforces exact success status; callers not opting in retain their behavior. Browser creation also requires 201. No success is claimed for an unexpected 200 or malformed response; no mutation is retried automatically.

Only after confirmation does the form show success and refresh the server tree. A viewer can follow the new project's detail link. Manage-only creation has no project-list/detail link and performs no unauthorized project read. The completed creation form is disabled to prevent accidental repeated creation.

## D. Project detail

Implemented `/dashboard/donations/projects/[id]`, guarded by view before GET. Displays the backend title/reference/status/category/country/beneficiaries, descriptions, currency, target, collected amount, backend progress, remaining capacity after reservations and Cairo acceptance dates. Exact formatting reuses the existing BigInt formatter, including decimal-string values above JavaScript's safe integer range. Safe integer JSON numbers and canonical integer strings are accepted; unsafe numeric JSON values fail response validation.

Collected amounts are not called net revenue. Remaining capacity explicitly explains its reservation deduction; reservations are not described as collected donations. No aggregate or inferred financial counter is added.

Existing image/video resources can be previewed read-only when their resolved HTTP(S) URL belongs to the configured backend origin and contains no URL credentials. Unsupported, external, protocol-relative and unsafe URLs are omitted. Images use the existing Next image component without a new proxy; videos are public links. No gallery request, upload, attachment, cover, reorder or detach action exists.

Missing ids use the local not-found screen. Invalid numeric route identifiers never become arbitrary backend paths. Unavailable data produces shared Arabic error UI; 401 routes to login and 403 to no-access. Existing subtree loading/error boundaries apply.

## E. Project editing

Implemented `/dashboard/donations/projects/[id]/edit`, requiring **manage and view before detail GET**. The actual resource hydrates every editable field. Reference is read-only and absent from PATCH. Currency and financial counters are not editable. Successful updates adopt validated returned content, show confirmed success and refresh; failures preserve edits.

Unchanged target and category fields are omitted. This permits content edits when a target is locked by financial history or the historical category is inactive. The current inactive category remains visible as a historical assignment and cannot be newly selected. Without category permission, or if the complete catalog cannot be loaded, the category is displayed without a selector and omitted from PATCH.

Target editing requires verified configured currency matching the project's stored currency. Direct target PATCH additionally requires view and makes an authorized uncached detail preflight; mismatched historical currency fails **before PATCH**. Content-only PATCH and lifecycle writes continue to require manage independently. This extra target-read prerequisite avoids converting a historical-currency project using a different current currency. Backend transaction rules remain authoritative; the preflight is not an atomic lock or substitute for Laravel's financial-activity check.

Date controls explicitly use **Africa/Cairo** and produce offset-qualified UTC instants. Intl-based conversion validates calendar dates and exact round-trips, rejecting DST gaps and ambiguous folds rather than choosing an instant silently. Unchanged dates are omitted; when one changes, the other retains its original instant where unchanged. Ordered ranges are validated. Local checks do not invent missing dates or substitute for publication rules.

## F. Lifecycle

| Current state | Contextual actions |
| --- | --- |
| Draft | Publish, archive |
| Published | Pause, close |
| Paused | Resume, close |
| Closed | Archive |
| Archived | None |

The backend service requires both ordered acceptance dates and a future deadline when entering published state. Closing or archiving rejects reservations in `active`, `release_pending_reconciliation` or `exceptional_review`. Pause/resume are supported exact endpoints, not authored status patches. The service maps publish/resume to published state; current-state rules determine whether that transition is valid.

Every action opens the shared confirmation dialog with exact title/reference, action and Arabic explanation, including reservation restrictions and terminal archive state. Opening or cancelling sends no write. Confirmation locks synchronously; pending controls cannot duplicate or dismiss the request. There is no optimistic status/success, project DELETE, automatic retry or reservation bypass.

Only a validated 200 resource in the requested resulting state confirms success. On backend 422/409 the dialog retains the rejection, performs an authorized detail read to obtain current state, and disables confirmation if the selected action is no longer contextually valid. Read failure does not manufacture a new state. Backend errors are retained alongside Arabic guidance; 401/403 use the existing login/no-access destinations. Network or malformed acknowledgements tell the user the operation could not be confirmed.

## G. Category integration

Category choices use the actual raw Laravel paginator with `per_page=100`, requesting every page until `last_page`. A test and browser fixture contain **101 categories**, with the chosen active category on page two. Inactive categories are excluded from new choices. No category call occurs without `donations.categories.view`; project manage does not imply that permission.

If a page fails or returns inconsistent pagination, the partial list is discarded and selection is visibly unavailable. A 1,000-page defensive bound also fails visibly instead of silently presenting a truncated catalog. No unregistered search or filtering parameter is invented. Existing category CRUD and its independent permissions are unchanged.

## H. Navigation and authorization

Existing list titles now link to detail; manage-authorized viewers receive create/edit controls. Creation has a breadcrumb; detail/edit have Arabic breadcrumbs. Existing filters, pagination, overview counts, sidebar and category destinations remain in place. `donations.projects.manage` metadata is now available without adding another sidebar child or granting it automatically. All twelve permission strings and supervisor presets remain unchanged.

| Actor | Detail/list | Direct create | Edit | Content/lifecycle BFF writes |
| --- | --- | --- | --- | --- |
| Project view only | Allowed | Denied | Denied | Denied |
| Project manage only | Denied | Allowed, subject to verified currency | Denied | Allowed by manage; target PATCH separately requires view/preflight |
| Project view + manage | Allowed | Allowed, subject to verified currency | Allowed | Allowed, subject to backend rules |
| Category-only / no project grants | Denied | Denied | Denied | Denied |
| Ordinary active admin | Allowed | Allowed, subject to verified currency | Allowed | Allowed, subject to backend rules |

BFF routes are fixed collection POST, detail GET/PATCH and allowlisted lifecycle POST. Mutations enforce same-origin, current server-side session/actor, exact permission, identifier and strict operation DTO before project operations. Tokens remain on the server; no credential prop, credential URL, auth-header logging, wildcard permission, new role, implicit view grant, arbitrary upstream target or alternate login path was added. Laravel remains final authority.

## I. Files changed

This list identifies this phase separately from prior uncommitted additions.

Modified:

- `.env.example` and `src/core/env/server.schema.ts` — optional verified server currency, no default.
- `src/core/api/server-api-client.core.ts` and `.test.ts` — opt-in exact success status and three regression cases.
- `src/core/authorization/dashboard-access.ts` — create/manage and combined edit permissions.
- `src/core/authorization/dashboard-modules.ts` — project-manage integration state.
- `src/shared/components/layout/dashboard-breadcrumbs.ts` — create/detail/edit labels.
- `src/app/(protected)/dashboard/donations/projects/page.tsx` — authorized manager controls.
- `src/features/donations/presentation/donations-views.tsx` — detail/create/edit links.
- `src/features/donations/categories/categories.module.css` — additive project detail/media layout styles; prior category rules retained.
- `src/features/supervisors/supervisors.contracts.test.ts` — expected implemented project-manage metadata.
- `src/features/donations/donations.test.tsx`, `donations.routes.test.tsx`, `donations-permissions.security.test.tsx` — integrate authorized project functionality while retaining original test names and strict read-only boundaries outside category/project subtrees.

Added under `src/features/donations/projects/`:

- `projects.contracts.ts`, `projects.countries.ts`, `projects.time.ts` — resource/write contracts, backend-dataset ISO country codes and Cairo conversion.
- `projects.repository.ts`, `projects-bff.ts`, `projects.server.ts`, `projects.client.ts` — fixed authenticated operations, current-actor/DTO enforcement, guarded loading, full category pagination and browser adapter.
- `projects-form.tsx`, `projects-detail.tsx` — content forms, read-only detail and confirmed lifecycle actions.
- `projects.test.tsx`, `projects.server.test.tsx` — 126 project tests.

Added protected route files:

- `src/app/(protected)/dashboard/donations/projects/new/page.tsx`
- `src/app/(protected)/dashboard/donations/projects/[id]/page.tsx`
- `src/app/(protected)/dashboard/donations/projects/[id]/edit/page.tsx`
- `src/app/(protected)/dashboard/donations/projects/not-found.tsx`

Added BFF route files:

- `src/app/api/donations/projects/route.ts`
- `src/app/api/donations/projects/[id]/route.ts`
- `src/app/api/donations/projects/[id]/[action]/route.ts`

Evidence: this report; `docs/phase-03b2/browser-review.mjs`, `browser-results.json`, `test-results.json` and the 51 screenshots enumerated in the browser manifest.

No dependency manifest/lockfile, shared UI primitive, backend/public frontend, Payments module, schema, actual environment file or production deployment configuration changed.

## J. Tests

| Executed check | Result |
| --- | --- |
| Focused Donations, supervisors and shared API-client suites | **307 passed, 9 files** |
| New project suites | **126 passed, 2 files**, included above |
| New shared API-client status checks | **3 passed**, included above |
| Full `npm test` with JSON reporter | **1,307 passed, 0 failed, 201 files** |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS, 0 errors; unchanged 3 existing warnings |
| `npm run build` | PASS; new protected and BFF routes included |
| `git diff --check` | PASS |
| Production Chrome browser QA | PASS, isolated synthetic upstream |

All **1,178 original test names are retained and passing**; 129 tests were added. No test was skipped, removed or renamed to hide a regression. Concise full-run/baseline comparison is in [test-results.json](phase-03b2/test-results.json). The original repository/auth/navigation/category/list/financial-read tests remain included.

New checks cover exact DTOs and raw/resource distinctions; required/optional/null fields; Unicode lengths and ISO country codes; immutable reference and forbidden counters/state/currency; BigInt precision, overflow, canonical decimals and large strings; unknown/mismatched currency and authorized target preflight; summer/winter Cairo round-trips and rejected gap/fold/invalid dates; missing session/current-actor failures and independent view/manage; same-origin checks; fixed routes without DELETE/media/financial writes; exact 201 acknowledgements; current-state lifecycle acknowledgements; 401/403/404/409/422/503/network failures without retries; exact display and escaped descriptions; guard-before-read; full/failed category pagination and safe public media URLs.

Browser checks exercise the actual interactive submit/confirmation locks, field hydration, retained errors, focus, server refresh and authoritative lifecycle rejection. Backend PHP tests were inspected, not executed. Existing lint warnings remain gallery-media.mapper and join-applications-bff.core unused variables and tourism-admin-view's existing image warning.

## K. Browser review

Executed the existing Chrome/Playwright approach with a production Next process on loopback **3321** and an in-memory Node API on **3320**. No request reached Laravel or any provider. Fixture writes mutate memory only. Playwright is the existing temporary external installation; no application dependency was added. The runner stops its own browser and servers.

At **1440×1000** and **390×844**, the runner verified admin creation, duplicate reference with focused errors, decimal precision validation, one POST for rapid duplicate submission, category choice after the first 100, exact detail money, actual edit hydration, read-only reference, omitted historical category/unchanged target, confirmed PATCH and rejected target changes after financial activity. It exercised publish/pause/resume/close/archive confirmations, one write for rapid confirmations, expired publication-window rejection, unresolved-reservation rejection, archived terminal UI and a concurrent stale transition that refreshes current state and disables confirmation.

Viewer controls, category-permission denial without category requests, manage-only creation without project reads, denied/category-only actors without project requests, empty listing, unavailable detail and missing project were checked. A separate Next restart **without currency configuration** verified disabled creation and direct BFF POST503 with no upstream mutation. No document overflow or browser page errors occurred. These are desktop browser viewport checks, not physical-device certification.

Representative screenshots were visually inspected, including the scrolled mobile form:

- [Desktop detail and exact financial presentation](phase-03b2/1440-detail.png)
- [Mobile hydrated editor](phase-03b2/390-edit-hydrated.png)
- [Mobile target, historical category and Cairo dates](phase-03b2/390-edit-funding-cairo.png)
- [Confirmed creation](phase-03b2/1440-create-confirmed.png)
- [Reference validation](phase-03b2/1440-reference-validation.png)
- [Target restriction](phase-03b2/390-target-immutable-422.png)
- [Mobile publish confirmation](phase-03b2/390-publish-confirmation.png)
- [Reservation restriction](phase-03b2/390-reservation-conflict.png)
- [Stale transition, disabled confirmation](phase-03b2/1440-stale-transition.png)
- [Manage-only creation](phase-03b2/390-manage-only-create.png)
- [Unverified currency, disabled creation](phase-03b2/390-unverified-currency.png)

All **51 actual screenshot filenames**, sanitized fixture bodies/requests and observations are in [browser-results.json](phase-03b2/browser-results.json). The shared shell scrolls internally; full-document screenshots show the visible pane, and the additional funding capture scrolls to the lower editor fields. Screenshot capture waits for dialog animation to settle.

Reproduce after `npm run build` with `PLAYWRIGHT_MODULE` pointing at an installed Playwright package and `node docs/phase-03b2/browser-review.mjs`. `CHROME_PATH` can override the Windows Chrome executable. Requires free loopback ports 3320/3321. The harness supplies currency only to its synthetic server and also tests omission; do not copy that fixture setting into a real deployment without verification.

## L. Remaining gaps

**NOT VERIFIED:** live Laravel authentication/project mutations, effective deployed currency, real financial records, database uniqueness/collation, concurrent Laravel lifecycle/target races, production infrastructure, physical devices or exhaustive accessibility. Synthetic green gates do not establish live or financial readiness.

Creation and target editing remain unavailable by default until the server currency setting is explicitly verified. Deployment configuration must stay aligned with Laravel; a frontend preflight cannot make independent configuration changes atomic. Existing historical projects with other currencies remain readable and content-editable but cannot have their target converted ambiguously.

For integer values beyond JavaScript's safe range, Laravel must serialize minor units as decimal strings. Already-rounded numeric JSON is rejected. A write may have occurred before an invalid/unsafe acknowledgement is discovered; the UI reports an unconfirmed operation and does not retry. Inspect the actual project before attempting another write. The fresh-create financial-default issue is handled without invented counters, not repaired in backend source.

Unresolved backend discrepancies remain documented: Admin sort lacks an allowlist, and reference PATCH validation differs from the service whitelist. No arbitrary sort or reference editor was added. Category deletion/assignment concurrency, broader backend-only non-Donations permissions and media-write design remain outside scope. Read-only media preview currently accepts the backend origin only; external CDN media is omitted pending an approved trust contract.

## M. Phase 03B-3 readiness

The following verified media contracts are **documentation only**; none was called or implemented as a write:

| Endpoint suffix after `/api/admin/donation-projects/{project}` | Method | Contract |
| --- | --- | --- |
| `/media` | POST | `gallery_media_id` existing integer; `role=cover\|gallery\|video`; optional nullable caption max255; 201 resource |
| `/media/reorder` | PUT | Nonempty items; distinct integer ids and distinct nonnegative sort orders; every selected item must be an image belonging to this project; resource collection |
| `/media/{media}/cover` | PUT | Existing project image only; 200 resource; cover uses image sort order zero |
| `/media/{media}` | DELETE | Project attachment only, 204; wrong parent422, binding miss404 |

All project-media writes require `donations.projects.manage`; editor reads separately require view. The service reuses existing GalleryMedia, requires an approved image/video MIME/type, public-disk file existence and actor ownership or `gallery.manage`; duplicate attachment is422. Gallery listing/upload/file/delete is independently guarded by `gallery.manage` and must reuse the existing gallery feature. Project detach is not permission to delete a gallery asset. Media resources expose id/uuid/type/url/mime/caption/sort_order. Future work must verify full gallery pagination, selection/ownership, approved MIME contracts and isolated HTTP behavior without changing financial data.

## N. Final verdict

**COMPLETE within local/synthetic acceptance.** Project creation with verified-currency gating, guarded detail, real editing with immutable reference, complete permission-sensitive category choices, and confirmed lifecycle management are integrated. All 1,178 baseline tests plus 129 new tests pass; full suite, build, typecheck, lint and desktop/mobile browser checks pass. Live acceptance and currency verification remain explicit deployment prerequisites. No media write, payment/refund/donation mutation, backend/public change, real record mutation, commit or deployment occurred.
