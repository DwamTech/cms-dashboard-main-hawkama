# Phase 03B-1 — Donations Categories Management

Date: 2026-10-24 (Africa/Cairo). Scope: `cms-dashboard` only. Verdict: **COMPLETE for the implemented local/synthetic acceptance scope**. Live Laravel acceptance remains unverified.

## A. Initial state

Preserved the existing uncommitted Phase 03A and 03A-F1 work. The prior green baseline was 1,096 tests in 197 files. The final suite retains all those test names and adds 82 category tests: **1,178 passed, 0 failed, 199 files**. No reset, branch switch, commit or deployment.

Read repository instructions (`AGENTS.md`, `CLAUDE.md`), the prior phase reports, Donations feature/auth/navigation/supervisor contracts, existing Books category CRUD/BFF/client patterns, shared form/dialog/table components, and installed Next.js 16 Route Handler guidance. Reused authenticated Route Handlers, not a new Server Action or login architecture.

Backend inspection was read-only: `routes/api.php:103–104`, `DonationProjectController`, `DonationProjectCategoryController`, `DonationProjectCategory`, foundation migration defaults, permission catalog/middleware, and `DonationProjectApiTest`. Categories have no dedicated FormRequest or category service in this checkout: the write rules and reference-protection check are inline in `DonationProjectController`.

## B. Verified category API contract

All paths below are under `/api/admin/donation-project-categories`. Every route requires `auth:sanctum`, an active `dashboard.actor` and its exact permission. Manage and view are independent; neither implies the other. Ordinary admin and explicit reconciliation-grant policy are preserved.

| Method / path | Permission | Input | Actual response |
| --- | --- | --- | --- |
| GET collection | `donations.categories.view` | `page`; `per_page` default 15, clamped 1–100; ordered by name | Raw Laravel paginator, 200 |
| GET `/{category}` | `donations.categories.view` | Category route-model id | Raw model, 200 |
| POST collection | `donations.categories.manage` | Required `name`, `slug`: strings max 255; slug unique; optional nullable string `description`; optional boolean `is_active` | Raw new model, 201 |
| PATCH `/{category}` | `donations.categories.manage` | `name`/`slug` optional when omitted, strings max 255 when supplied; slug unique excluding current id; nullable optional description; optional boolean active flag | Raw updated model, 200 |
| DELETE `/{category}` | `donations.categories.manage` | No authored data body | 204 with no JSON body; referenced category rejected with 422 |

Raw model fields consumed: numeric safe id, uuid, name, slug, description (`string|null`), active boolean; created/updated timestamps are accepted when available. No `{data: model}` resource wrapper is assumed. The raw paginator has top-level `data`, `current_page`, `last_page`, `per_page`, `total`, and Laravel URL/link fields. The adapter validates consumed fields and constructs internal pagination URLs, ignoring upstream navigation URLs.

Database defaults verified: `description` nullable; `is_active=true`. Creation explicitly supplies these two values when omitted from a valid BFF request so the unrefreshed raw Eloquent creation response includes them. PATCH preserves omission; it never resets unrelated omitted fields. The UI supplies all four editable fields. Id/uuid/timestamps are never submitted.

There is no slug regex, slug-generation service, ASCII restriction, search/filter contract, project-count field, or financial category statistic. Arabic/free-form slugs remain editable without slug normalization. Uniqueness and database collation remain backend authority. Local string limits count Unicode characters rather than UTF-16 code units, matching the 255-character rule; whitespace-only required fields are rejected.

Errors:

- 401 unauthenticated/expired token; 403 missing permission, inactive/non-dashboard actor or rejected origin at the BFF; 404 missing route-model category.
- Laravel validation: 422 with `{message, errors:{field:[messages]}}`, including duplicate slug.
- Referenced deletion: 422 with `{message:'Referenced categories cannot be deleted.'}` and no field-error array. This is not bypassed or converted into archive/reassignment.
- Network/timeouts, upstream 5xx and malformed success bodies use existing shared error normalization. BFF responses use the dashboard's `ApiResponse` wrapper; Laravel raw responses are validated before that wrapper is created. Successful browser-facing DELETE remains an empty 204.

The existing backend feature tests explicitly cover independent view/manage grants, raw category creation/detail, duplicate slug, active changes, referenced deletion refusal and successful 204. Those PHP tests were inspected, not executed in this phase.

## C. Navigation and authorization

Implemented `/dashboard/donations/categories`, `/dashboard/donations/categories/new`, and `/dashboard/donations/categories/[id]/edit`. Added Arabic categories and edit breadcrumbs. The existing Donations parent filters each child independently and uses the first permitted child as its destination, so a categories-only actor reaches categories without project access.

| Actor grants | List/detail read | Creation page and POST | Editor page | PATCH/DELETE BFF | Donations navigation |
| --- | --- | --- | --- | --- | --- |
| categories.view only | Allowed | Denied | Denied | Denied | Categories only |
| categories.manage only | Denied | Allowed through direct `/categories/new` URL | Denied: cannot load current data | Allowed, subject to Laravel | No read-menu entry |
| categories.view + manage | Allowed | Allowed | Allowed | Allowed | Categories, with supported actions |
| projects.view only | Denied | Denied | Denied | Denied | Existing overview/projects only |
| No Donations grants | Denied | Denied | Denied | Denied | Hidden |
| Ordinary active admin | Allowed | Allowed | Allowed | Allowed | All three implemented children |

Manage-only creation is a standalone page that needs no category GET and has no list link. It is reachable by direct URL/bookmark; no read navigation is invented for that actor. Editing requires **both** manage and view before detail GET. The API's actual write authority remains manage-only, so PATCH/DELETE do not artificially acquire a view requirement. They still enforce current actor authorization independently of the UI.

Both category permission metadata entries now indicate available functionality, without creating duplicate sidebar entries. Other future Donations permissions remain backend-only. Renamed the prior `donationsBackendOnlyPermissions` key collection to `donationsAdditionalPermissions` because that collection now includes implemented category grants; all twelve exact permission strings remain unchanged. Supervisor role presets retain their F1 values and do not automatically select new category grants.

BFF handlers expose only fixed category operations under `/api/donations/categories` and `/{id}`. Each mutation checks the existing same-origin policy, loads the current actor through the existing auth repository, checks manage, validates id/DTO, and then uses `serverApiClient` with the server cookie token and `no-store`. Reads require view. Unauthorized category requests do not perform a category operation. No arbitrary backend target, Sanctum-token prop, credential URL, new role, wildcard permission or automatic mutation retry was introduced.

## D. Category listing

Page title: **تصنيفات مشاريع التبرعات**. Displays name, slug, description and active/inactive badge. Long Arabic text wraps; status badges stay readable. Uses shared cards, table responsive classes and labeled cells. At narrow widths, the existing table system renders stacked cards.

Supports real `page`/`per_page` URL queries, with previous/next URLs built from the raw paginator. No unsupported search, status filter, project counts or monetary aggregates. Timestamps are accepted by the DTO but omitted from this initial table to keep the list compact.

Create/edit/delete controls require manage in addition to the list's view guard. Empty/out-of-range results retain pagination. Shared skeleton/error boundaries cover the subtree. Unavailable/malformed upstream results render Arabic error UI; 401 routes to login, 403 to no-access, and missing detail to the local not-found screen.

## E. Creation

Shared form components provide required name/slug, nullable description and active checkbox. Required and 255-character errors are field-specific; there is no invented description maximum. Backend field errors are preserved, including duplicate slug. No slug suggestion/normalization is imposed.

Validation runs in both browser form and server BFF. The write DTO is strict and rejects unknown financial/project fields. A synchronous ref lock plus pending disabled controls prevents duplicate submission, including two rapid `requestSubmit()` calls before React renders its pending state. No automatic retry.

Success is shown only after a validated Backend 201 response. The creation form resets after confirmation, announces the confirmed name, and refreshes the server tree. Managers with view can return to the freshly loaded list; manage-only creation refreshes without any category read. Recoverable errors retain entered values. Error summaries receive focus and are announced; fields have error descriptions.

## F. Editing

The server requires manage and view, validates the numeric id, then fetches the actual raw category model. The form hydrates name/slug/description/active state and sends a real PATCH containing only those fields. Duplicate slug, 404 stale record, 401/403 and unavailable failures are handled without optimistic list edits. Recoverable failures preserve the user's changes.

On confirmed success, the form adopts returned values, announces the saved name and calls `router.refresh()`. Returning to the list obtains uncached data. A missing detail uses the category not-found screen. Synthetic browser checks also remove a category after its edit form has loaded, then verify that PATCH 404 preserves the entered name and never reports success.

## G. Deletion

Managers see a shared confirmation dialog containing the exact selected category name and an irreversible-action warning. Opening/cancelling does not send DELETE. The UI describes the referenced-category restriction without implying that projects will be deleted.

Confirmation locks duplicate calls synchronously; pending dialog controls cannot dismiss or resubmit the operation. Upstream and browser-facing 204 bodies are not parsed as JSON. After confirmed success, the selected row is removed locally and the authoritative list is refetched. A browser timing check exposed a row occasionally remaining visible during refresh; tracking **only acknowledged deletions** resolves that display race without an optimistic deletion. No row disappears before the 204 acknowledgement.

Referenced-category 422 leaves the dialog, category and projects unchanged and explains the restriction in Arabic. Other failures retain the row; 401/403 follow existing login/no-access handling; 404 reports a missing/deleted record. There is no detach, reassignment, cascade, archive fallback or retry.

## H. Files changed in this phase

Existing uncommitted work from prior phases remains intact. The following list identifies this phase's additions/modifications.

Modified:

- `src/core/authorization/dashboard-access.ts` — category/new route permissions and combined edit access.
- `src/core/authorization/dashboard-modules.ts` — category view/manage integration metadata; renamed key-collection import.
- `src/shared/components/layout/dashboard-navigation.ts` — category child and independently authorized parent destination.
- `src/shared/components/layout/dashboard-breadcrumbs.ts` — category/create/edit labels.
- `src/features/auth/domain/auth.contracts.ts` and `donations-permissions.ts` — collection rename only; exact permission keys retained.
- `src/features/supervisors/supervisors.contracts.test.ts` — expected available category capabilities; presets remain unchanged.
- `src/features/donations/donations.test.tsx` — admin's implemented category destination; retain project/financial read-only scan outside the explicitly authorized category subtree.
- `src/features/donations/donations-permissions.security.test.tsx` — updated implemented/backend-only classification and category-only menu expectations, preserving project denial and all prior test names.

Added under `src/features/donations/categories/`:

- `categories.contracts.ts` — strict write DTOs, raw model/paginator and bounded query parsing.
- `categories.repository.ts` — fixed authenticated category API operations.
- `categories-bff.ts` — independent origin/session/permission/id/body enforcement and responses.
- `categories.server.ts` — guarded SSR reads and BFF runtime wiring.
- `categories.client.ts` — browser BFF mutations, no retry, 204/error handling.
- `categories-ui.tsx` — list, forms, validation, confirmation and confirmed-write refresh.
- `categories.module.css` — local RTL wrapping/layout/status styles using shared tokens.
- `categories.test.tsx` and `categories.server.test.tsx` — 82 focused tests.

Added routes:

- `src/app/(protected)/dashboard/donations/categories/page.tsx`
- `src/app/(protected)/dashboard/donations/categories/new/page.tsx`
- `src/app/(protected)/dashboard/donations/categories/[id]/edit/page.tsx`
- `src/app/(protected)/dashboard/donations/categories/not-found.tsx`
- `src/app/api/donations/categories/route.ts`
- `src/app/api/donations/categories/[id]/route.ts`

Added evidence: this report; `docs/phase-03b1/browser-review.mjs`, `browser-results.json`, `test-results.json`, and the 26 screenshots enumerated in `browser-results.json`.

No shared UI primitive, dependency manifest/lockfile, backend/public frontend, Payments module, schema, environment or deployment configuration changed. No real category/account/financial mutation, commit or deployment occurred.

## I. Executed checks

| Check | Actual result |
| --- | --- |
| Focused category tests | **82 passed**, 2 files: 69 contract/BFF/client/view tests and 13 server/page-guard tests |
| Focused Donations/authorization/layout regression run | **316 passed**, 17 files |
| Full `npm test` with JSON reporter | **1,178 passed, 0 failed**, 199 files |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS, 0 errors; unchanged 3 warnings |
| `npm run build` | PASS; category pages and BFF endpoints included |
| `git diff --check` | PASS |
| Desktop/mobile Chrome category QA | PASS with isolated synthetic upstream |

Evidence: [test-results.json](phase-03b1/test-results.json). All 1,096 baseline test names remain present. No test was skipped/removed to hide a regression. Existing assertions were updated only where implementing categories changes their previous phase contract: category navigation/integration and authorization to perform category-only writes. The old project/financial boundary assertion remains outside that exact subtree; new tests independently verify category-only targets, strict DTOs and absence of unrelated writes.

Coverage includes independent view/manage/admin/no-grant/project-only behavior; raw envelopes and invalid/missing values; real pagination; Arabic/free-form slugs and Unicode length limits; optional/default/null fields; strict unrelated-field rejection; valid POST/PATCH; malformed JSON; duplicate slug errors; current-actor lookup failures; unsafe/canonical origins; no-session/no-lookup; invalid identifiers; missing/stale records; empty/unavailable states; manager controls; genuine field hydration; DELETE 204 without JSON; 422 reference protection; 401/403/404/503 and no retries. Browser interaction tests cover duplicate-submit prevention, confirmation, focus, retained edits and refresh.

Lint warnings remain the existing unused variables in gallery-media.mapper and join-applications-bff.core and the existing tourism-admin-view `<img>` warning. No new warning or dependency was introduced. PHP tests were not run against any database.

## J. Browser review

Used the established Chrome/Playwright approach against a production Next process on loopback 3319 and an in-memory Node category API on 3318. Playwright came from the existing temporary external installation; no application dependency was added. Fixture mutations affect memory only; no live Laravel endpoint was contacted. The runner stops its own servers/browser.

At **1440px desktop** and **390px mobile**, verified:

- Categories-only parent/child navigation; no overview/projects access.
- Viewer list with no write controls, manager controls, ordinary admin navigation, and project-only/no-grant denial without category calls.
- Raw paginated listing, next page with preserved page size, long Arabic names/slugs and responsive layout.
- Create, duplicate slug and error focus; Arabic slug submitted unchanged; inactive creation; rapid duplicate submission produces one POST.
- Actual edit hydration, PATCH persistence, repeated submission lock and refreshed listing.
- Delete confirmation includes the exact long name, keyboard focus stays within the dialog, and no request occurs before confirmation.
- Referenced 422 keeps the record; two rapid confirmations produce one acknowledged DELETE; the row disappears after success and a fresh list request follows.
- Stale edit PATCH 404 preserves changes; subsequently missing GET shows the not-found page.
- Empty, unavailable and forbidden screens.
- Manage-only direct creation succeeds without category GET; list/edit remain denied.
- No document overflow or browser page errors.

Representative screenshots were visually inspected. Artifacts are synthetic, not production records:

- [Desktop categories-only list](phase-03b1/1440-viewer-list.png)
- [Desktop admin list](phase-03b1/1440-admin-list.png)
- [Create validation](phase-03b1/1440-create-validation.png)
- [Mobile edit form](phase-03b1/390-edit-form.png)
- [Mobile deletion confirmation](phase-03b1/390-delete-confirmation.png)
- [Mobile referenced-category 422](phase-03b1/390-referenced-422.png)
- [Stale edit](phase-03b1/390-stale-edit.png)
- [Missing category](phase-03b1/390-missing-category.png)
- [Manage-only denied listing](phase-03b1/390-manage-only-denied.png)

All 26 actual screenshot filenames and the sanitized fixture request log are in [browser-results.json](phase-03b1/browser-results.json). The shared shell scrolls internally, so screenshots show its visible pane. Reproduce after `npm run build` using `PLAYWRIGHT_MODULE` pointing to an installed Playwright package and `node docs/phase-03b1/browser-review.mjs`; optional `CHROME_PATH` overrides the default Windows Chrome executable. Ports 3318/3319 must be free.

## K. Remaining limitations

**NOT VERIFIED:** live Laravel authentication/category mutations, actual database collation/slug uniqueness behavior, concurrency/reference races, production configuration, physical devices or real account data. Synthetic success does not establish live acceptance. The strict auth enum still recognizes the existing frontend catalog plus all actual Donations grants, rather than accepting arbitrary other backend-module keys.

The backend reference-protection implementation is authoritative and unchanged. This phase does not repair or make guarantees about backend concurrent category deletion/project assignment. No unsupported filters, timestamps-as-counters, financial totals or project reassignment workaround were introduced. Manage-only users intentionally need the direct creation URL because read navigation requires view.

## L. Phase 03B-2 readiness

Read-only verified project contracts remain as documented in Phase 03A; no project CRUD or lifecycle UI was added:

| Backend endpoint | Permission | Contract for future work |
| --- | --- | --- |
| GET `/api/admin/donation-projects` and `/{project}` | `donations.projects.view` | Resource paginator / `{data: ProjectResource}`; distinct from raw category responses |
| POST collection | `donations.projects.manage` | Required unique reference max 64, title max 255, positive decimal-string target amount; optional descriptions, country/category/beneficiaries and acceptance dates; 201 resource |
| PATCH `/{project}` | `donations.projects.manage` | Supported partial values only; category must be active when newly selected; target immutable after financial activity |
| POST `/{project}/publish`, `/pause`, `/resume`, `/close`, `/archive` | `donations.projects.manage` | State transitions enforced by backend service; 422 on invalid state/window/unresolved reservations |

Future project editors need project view independently of manage to load data. A category selector needs `donations.categories.view` independently of project manage. Currency is backend-configured and financial counters are not editable. Draft→published/archived; published→paused/closed; paused→published/closed; closed→archived; archived terminal. Publishing requires an ordered acceptance window whose end is in the future; closing/archiving rejects unresolved reservations. No project DELETE endpoint exists.

Retain the previous report's unresolved source discrepancies: Admin project sort is not allowlisted; patch validation accepts reference but the service whitelist does not apply a reference change. Those backend contracts need resolution before offering arbitrary sorting or editable references. Media remains out of this phase and separately requires its verified project/gallery permissions.

## M. Final verdict

**COMPLETE.** Functional category listing, creation, editing and confirmed deletion are integrated into the shared dashboard with independent permissions, current-session server authorization, strict category DTOs and verified raw Laravel contracts. All 1,096 baseline tests are retained and passing; 82 new tests pass; full suite/build/typecheck/lint and isolated desktop/mobile checks pass. Live Laravel acceptance is explicitly unverified. No project CRUD, media, donation/financial action, backend/public change, commit or deployment was performed.
