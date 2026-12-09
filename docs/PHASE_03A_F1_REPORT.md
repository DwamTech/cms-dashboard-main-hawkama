# Phase 03A-F1 — Donations permissions and shared regression remediation

Date: 2026-10-24 (Africa/Cairo). Verdict: **COMPLETE**. All required local quality gates pass.

## A. Initial state

Phase 03A already supplied the Donations sidebar, read-only overview and project list, authenticated Admin GET requests, filters/pagination, exact minor-unit formatting and denied-access handling. Those page, repository, formatting and financial-read-only implementations are unchanged by F1.

The active worktree contained the uncommitted Phase 03A implementation. It was preserved. The initial full run reproduced **1,047 passed / 10 failed**, in 196 test files. The existing untouched-HEAD archive recorded **1,008 passed / the identical 10 failed**, in 194 files, at commit `1413bf9f540ad52976ebfe1d7824fdd24a3b6fcf`. Its saved results were read and compared with the new initial run; the failing-name sets match exactly. No branch switch, reset, commit, deployment or active-worktree replacement was used.

Read the repository `AGENTS.md`, `CLAUDE.md`, Phase 03A report and regression evidence, the installed Next.js 16 Server/Client Component guidance, and the actual auth, session, authorization, supervisor, navigation and failing-test implementations. Backend inspection was read-only.

## B. Backend permission authority

Exact Donations keys from `DwamCMS/app/Support/DashboardPermissionCatalog.php`, corroborated by `routes/api.php` and Donations controllers:

| Permission | Frontend integration after F1 |
| --- | --- |
| `donations.categories.view` | Valid metadata; backend-only |
| `donations.categories.manage` | Valid metadata; backend-only |
| `donations.projects.view` | Valid metadata; existing overview/project list |
| `donations.projects.manage` | Valid metadata; backend-only |
| `donations.updates.view` | Valid metadata; backend-only |
| `donations.updates.manage` | Valid metadata; backend-only |
| `donations.updates.publish` | Valid metadata; backend-only |
| `donations.donors.view` | Valid metadata; backend-only |
| `donations.donors.manage` | Valid metadata; backend-only; no new screen or invented route |
| `donations.donations.view` | Valid metadata; backend-only |
| `donations.reconciliation.view` | Valid metadata; backend-only |
| `donations.reconciliation.decide` | Valid metadata; backend-only; explicit grant required |

There is no `donations.reports.view`, `donations.reconciliation.resolve` or `donations.*` wildcard in this catalog. These illustrative/unknown strings remain rejected. A new source-contract test compares all twelve frontend keys with the actual backend catalog subset, rather than trusting the task's illustrative names.

Authority reviewed:

- `CheckDashboardActor` refreshes the authenticated actor and requires `User::isDashboardUser()`.
- `User::isDashboardUser()` requires active status and an existing dashboard role: admin/editor/author/reviewer.
- `User::hasDashboardPermission()` allows active ordinary admins and otherwise requires the exact stored grant. It does not infer Donations view from manage.
- `CheckDashboardPermission` rejects unknown permissions and retains the existing fatwas-specific workflow rule. Its `requiresExplicitGrant` branch requires `hasExplicitDashboardPermission` for `donations.reconciliation.decide`, including admins.
- `DashboardAuthController` emits active dashboard actor metadata; admins receive an empty `dashboard_permissions` array and delegated actors receive their stored keys. Login and `/dashboard/me` use the same actor structure.

`super_admin` remains rejected by the actual auth role parser. No new role or bypass was added. Broader non-Donations backend-only domains remain outside this phase; arbitrary unknown permission strings are still rejected by the existing strict enum.

## C. Frontend auth alignment

Added a source-defined Donations label/key module. The existing `dashboardPermissions` enum now includes the eleven formerly omitted keys, while retaining `donations.projects.view`. Existing Zod login, `/dashboard/me`, supervisor read/edit and query schemas derive from this enum, so they recognize and preserve the exact grants without a second parser or wildcard.

The module registry documents those eleven as `backend-only`, with Arabic labels and no route/navigation label. Only the existing project-view entry remains `available`. Menu generation still filters integration state and checks real route permissions. Categories-only, project-manage-only, category-manage-only, all-backend-only and no-Donations actors can authenticate but cannot open the existing Donations pages or see their menu.

The central permission helper now mirrors Laravel's explicit-grant exception for `donations.reconciliation.decide` before the ordinary admin shortcut. This recognizes the authority rule without adding a decision screen or operation. An ordinary admin still accesses every ordinary permission as before. Since the current backend auth summary suppresses stored admin grants, an admin's explicit decision capability cannot be inferred from `/me`; it stays unavailable in this metadata unless explicitly represented. No current Donations UI depends on it.

Supervisor metadata/checklists can display the newly known grants and their backend-only status. Existing stored selections survive normalization and role changes. **Role presets preserve their pre-F1 selections:** the admin preset keeps all previously recognized keys, including Phase 03A's project-view key, and does not start selecting the eleven newly recognized backend-only Donations grants. Editor/author/reviewer presets are unchanged. No account, session or backend grant was modified; new grants can only be selected deliberately through the existing permission workflow.

Existing cookie/session validation, token handling, proxy, login/BFF endpoints and page guards are unchanged. Backend authorization remains authoritative.

## D. Baseline failure matrix

All ten cases were reproduced before editing. All ten occur in the saved untouched-HEAD baseline, and none was introduced by Phase 03A. File names below are relative to `src/`. Failure messages include Vitest's own abbreviated array/source rendering; exact recorded first-line messages and full test names are also retained in [regression-results.json](phase-03af1/regression-results.json).

| # | Test file and exact case | Original failure / assertion | Root cause and classification | Correction / final result |
| --- | --- | --- | --- | --- |
| 1 | `design-system/responsive-tables.test.ts` — `responsive table contract requires the shared responsive classes and a label for every cell` | `expected [ …(2) ] to deeply equal []`; two subject-index views reported missing responsive treatment | Windows `relative()` returned backslashes; the exact exception-map keys used `/`. Existing local CSS has the required container/cell-label treatment. Platform test defect, not a product defect. | Normalize native separators before exception-map lookup. The CSS requirements and every cell-label assertion remain intact. PASS. |
| 2 | `features/supervisors/supervisors.contracts.test.ts` — `supervisors contracts and presets matches the canonical roles and permission catalog` | `expected [ 'donations.projects.view', …(28) ] to deeply equal [ 'donations.projects.view', …(27) ]` | Literal integrated-permission expectation omitted `support_requests.manage`. Current registry marks it available and Laravel routes guard its implemented support endpoints with that key. Stale test expectation. | Add that exact existing permission in registry order. Backend-only Donations keys remain excluded from integrated permissions. PASS. |
| 3 | `features/pages/application/pages-bff-route-inventory.test.ts` — `Pages BFF route inventory keeps all eleven route files and all fourteen handlers behind the Pages module guard` | `expected [ …(11) ] to deeply equal [ …(11) ]` | Windows backslashes differed from the literal slash-separated route inventory. Platform test defect. | Normalize route paths. Still checks the exact 11 routes, 14 handlers, 14 module guards, and unchanged same-origin assertions. PASS. |
| 4 | `features/pages/presentation/page-editor-ux.test.ts` — `Pages editor information architecture puts the content builder before secondary Page and SEO settings` | JSX source did not match the one-line `<details ref={pageSettingsRef} className={styles.settingsPanel} open>` regex | The element is formatted across lines. Ref, class and `open` behavior are correct; SEO remains closed by default. Formatting-sensitive test defect. | Permit whitespace at attribute boundaries while still requiring exact refs, class, attribute order and the open/closed states. PASS. |
| 5 | `features/reports/presentation/reports-page-view.test.tsx` — `reports page view renders Arabic business data without technical or backend text` | Visible text did not contain `إجمالي المقالات` | Product uses `إجمالي ${dashboardCopy.modules.articles.plural}`. Default configured article label is `الأخبار`; customization is an established contract. Stale hardcoded label. | Assert the exact configured total label; preserve no technical/English/backend text assertions. PASS. |
| 6 | Same reports file — `reports page view renders aggregate views for enabled modules with deployment labels` | Visible text did not contain `المقالات` | Same configuration contract; product deliberately uses deployment labels rather than untrusted backend labels. Stale hardcoded label. | Assert `dashboardCopy.modules.articles.plural`; retain actual values, library label and untrusted-label rejection. PASS. |
| 7 | `features/tourism/presentation/batch8.integration.test.ts` — `Batch 8 admin tourism contracts unwraps the Laravel detail resource before rendering visitor data` | ENOENT opening `D:\Code\Donations\CMS_backend\app\Modules\Tourism\Http\Resources\AdminTourBookingDetailResource.php` | Workspace backend is `DwamCMS`; `CMS_backend` is an obsolete checkout-folder reference. Environment/path test defect. | Read the actual sibling backend resource. Preserve the visitor-resource assertion, exact frontend request contract and `resource.data` unwrap assertion. PASS. |
| 8 | `features/tourism/presentation/past-trips.integration.test.ts` — `Admin Past Trips experience renders media only from public URLs and handles missing or broken images` | ENOENT opening `D:\Code\Donations\CMS_backend\app\Modules\Tourism\Http\Resources\TourismPastTripMediaResource.php` | Same obsolete folder name. Actual read-only backend source uses `Storage::disk('public')->url($this->path)`. Environment/path test defect. | Point at `DwamCMS`, retaining the public-URL expression and all missing/broken-image UI assertions. PASS. |
| 9 | `app/(protected)/dashboard/_components/dashboard-content-views.test.tsx` — `dashboard content views shows the aggregate and per-module views without trusting backend labels` | Visible text did not contain `المقالات` | Current component renders configured `الأخبار`. Stale hardcoded label. | Assert configured article plural; keep exact counts, recorded-item text and backend-label rejection. PASS. |
| 10 | `app/(protected)/dashboard/_components/dashboard-insights.test.ts` — `dashboard insights uses available report values and preserves unavailable indicators` | Exact distribution array expected `{label:'المقالات',value:8}` but received configured `الأخبار` | Same deployment-copy contract. Stale hardcoded label. | Replace only the article label with configured plural; preserve exact distribution order/values and unavailable indicators. PASS. |

## E. Fix justification and limits

These fixes do not rewrite any Pages, reports, tourism, support or dashboard business implementation. The intended Arabic label behavior is established by `core/config/dashboard-copy.ts`, `core/env/client.ts` (`NEXT_PUBLIC_NAV_ARTICLES` defaults to `الأخبار`), customization documentation and existing configurable-copy tests. Using the configured label is an exact assertion of the actual deployment contract, not a looser substring workaround.

For responsive tables, the two exceptional subject-index CSS files were inspected before retaining their exception. Normalization only restores lookup consistency across platforms; it does not add a new exemption. For Pages, the same route list/handler totals and details-panel states remain mandatory. For tourism, backend resource files were read from the named actual repository and their original behavior assertions remain unchanged. These source-contract tests still require the sibling `DwamCMS` checkout in this workspace.

No original test was removed, renamed, skipped or suppressed. The evidence comparison confirms every original test name is retained. No broad snapshots or relaxed workflow assertions were introduced. No product defect requiring an unrelated business change was confirmed among the original ten failures.

## F. Security and auth regression

Added **39 focused security tests** in `features/donations/donations-permissions.security.test.tsx`. They exercise the real BackendAuthRepository/Zod adapter, real server DAL permission guards, existing navigation and both Donations server pages. Only the upstream fetch, cookie access, redirect primitive, runtime dependency wiring and Donations data-read service are isolated synthetic test dependencies.

Coverage includes:

- Exact equality with the backend Donations catalog; each of all twelve keys preserved by both login and `/me` parsing.
- Editor/author/reviewer with mixed valid grants; ordinary active admin with empty grant metadata; no `super_admin` shortcut.
- Project-view-only, category-view-only, project-manage-only, category-manage-only, all eleven backend-only grants, mixed grants including project view and no Donations grant.
- Menu and route access agree; both pages call the real guard before any Donations read. Denied actor cases never invoke the project service.
- No manage-to-view inference; no unimplemented menu; no accidental supervisor navigation for delegated actors.
- Inactive actors and invalid roles are rejected by existing strict auth parsing. Their guard path fails closed with the established auth-unavailable error; it does not manufacture an authenticated actor or read data.
- Missing session does not query `/me` or projects. Expired/invalid 401 and forbidden 403 from `/me` retain the established unauthenticated/login flow. Existing Phase 03A tests separately retain project-endpoint 401→login and 403→no-access behavior.
- Unknown/illustrative/wildcard keys still fail validation. Ordinary admins do not satisfy the explicit reconciliation-decision check without a named grant.
- Supervisor read/edit/normalization retains exact known grants, role changes do not synthesize them, presets add no newly recognized backend-only grants, and unchecked permission checklists remain unchecked.

The original **39 Phase 03A tests** remain passing. Project counts, published counts, pagination, filters, status/funding/currency formatting, authenticated Admin GET/no-store usage, empty/unavailable states and absence of mutation entry points remain covered. No financial metric or mutation operation was added.

## G. Files changed in F1

This list describes this follow-up, separately from the pre-existing uncommitted Phase 03A additions.

| File | Justification |
| --- | --- |
| `src/features/auth/domain/donations-permissions.ts` (new) | Exact twelve-key Donations label contract and eleven backend-only keys |
| `src/features/auth/domain/auth.contracts.ts` | Add exact known backend-only keys to the existing strict typed enum |
| `src/core/authorization/dashboard-modules.ts` | Label backend-only keys without routes/navigation |
| `src/core/authorization/dashboard-access.ts` | Mirror Laravel's explicit-grant reconciliation exception |
| `src/features/supervisors/supervisors.contracts.ts` | Preserve pre-F1 preset choices despite broader recognized metadata |
| `src/features/supervisors/supervisors.contracts.test.ts` | Restore support permission expectation; verify preserved admin preset |
| `src/design-system/responsive-tables.test.ts` | Native-separator normalization for exact CSS-exception lookup |
| `src/features/pages/application/pages-bff-route-inventory.test.ts` | Native-separator normalization for exact route inventory |
| `src/features/pages/presentation/page-editor-ux.test.ts` | JSX whitespace tolerance with unchanged panel-state requirements |
| `src/features/reports/presentation/reports-page-view.test.tsx` | Assert configured article labels in two cases |
| `src/features/tourism/presentation/batch8.integration.test.ts` | Actual sibling backend folder |
| `src/features/tourism/presentation/past-trips.integration.test.ts` | Actual sibling backend folder |
| `src/app/(protected)/dashboard/_components/dashboard-content-views.test.tsx` | Configured article label |
| `src/app/(protected)/dashboard/_components/dashboard-insights.test.ts` | Configured article label in exact distribution |
| `src/features/donations/donations-permissions.security.test.tsx` (new) | 39 real-adapter/guard/metadata/navigation regression tests |
| `docs/phase-03a/browser-review.mjs` | Reuse production-browser harness with configurable output and six actor personas |
| `docs/PHASE_03A_REPORT.md` | Historical report link to the resolved F1 findings; original evidence retained |
| `docs/PHASE_03A_F1_REPORT.md` (new) | This report |
| `docs/phase-03af1/regression-results.json` (new) | Initial/final/baseline comparison and exact original failing cases |
| `docs/phase-03af1/browser-results.json` (new) | Actual synthetic browser requests and observations |

New screenshot files, all under `docs/phase-03af1/`: `desktop-overview.png`, `desktop-projects.png`, `mobile-overview.png`, `mobile-projects.png`, `mobile-project-funding.png`, `empty-overview.png`, `empty-projects.png`, `unavailable-overview.png`, `unavailable-projects.png`, `forbidden.png`, `admin-navigation.png`, `mixed-navigation.png`, `denied-navigation.png`.

No backend/public frontend, Payments module, schema, environment file, deployment configuration, dependency manifest or lockfile was modified. No account grant, database operation, provider call, commit or deployment occurred.

## H. Executed gates

| Gate | Result |
| --- | --- |
| Initial full `npm test` with JSON reporter | Reproduced 1,047 passed / 10 failed, 196 files |
| Focused authorization/auth/supervisor/Donations and all remediated files | **269 passed, 27 files** |
| New real-adapter permission/security suite | **39 passed** |
| Existing Phase 03A suites | **39 passed**, retained within combined run |
| Final full `npm test` with JSON reporter | **1,096 passed, 0 failed, 197 files** |
| `npm run lint` | **PASS**, 0 errors; same 3 existing warnings |
| `npm run typecheck` | **PASS** |
| `npm run build` | **PASS**, both existing Donations routes included |
| `git diff --check` | **PASS** |
| Reused Chrome production-browser harness | **PASS**, desktop/mobile and actor/session checks |

The full suite was run with `npm test -- --reporter=json --outputFile=...` using temporary output files; concise retained evidence is [regression-results.json](phase-03af1/regression-results.json). Original ten remaining: **0**. New failures: **0**. Removed original test names: **0**. All original 1,057 tests and 39 added F1 tests pass. No need to infer gate status from an untouched baseline now.

Lint warnings remain the unchanged unused variables in gallery-media.mapper and join-applications-bff.core, and the existing tourism-admin-view `<img>` warning. They do not cause the lint script to fail. Backend source/HTTP tests were not executed; this phase's source assertions inspect the actual backend files without running Laravel or touching its database.

## I. Browser review

Reused `docs/phase-03a/browser-review.mjs` against a production Next server on loopback 3316 and synthetic read-only API on 3317. Playwright comes from the pre-existing temporary external installation; Chrome is headless. No application dependency was added. F1 output is isolated from historical screenshots with `QA_OUTPUT_DIRECTORY=docs/phase-03af1`.

Actual checks:

- 1440×1000 and 390×844 overview/projects, Arabic content, no document overflow, EGP/KWD separation, exact large decimal-string value and visible mobile funding card.
- Next-page request and GET filters resetting page; existing empty, unavailable and upstream 403 states.
- Ordinary admin: both Donations routes, valid BFF `/api/auth/session` response, retained articles/reports/supervisors links.
- Delegated reviewer with mixed genuine grants: both Donations routes, valid BFF session response and no supervisor link. Backend-only grants do not create additional Donations destinations.
- Category-view-only, project-manage-only, category-manage-only and no-grant actors: both routes redirect to no-access, Donations navigation absent, project request count unchanged.
- No browser page errors; fixture upstream log contains GET requests only. No request was sent to live Laravel, a payment provider or a financial mutation endpoint. The runner stopped its owned browser and servers.

Representative screenshots were visually inspected:

- [Admin sidebar and projects](phase-03af1/admin-navigation.png)
- [Mixed-grant delegated sidebar](phase-03af1/mixed-navigation.png)
- [No-access actor](phase-03af1/denied-navigation.png)
- [Mobile funding](phase-03af1/mobile-project-funding.png)

All request paths and observations: [browser-results.json](phase-03af1/browser-results.json). Reproduce after building with `PLAYWRIGHT_MODULE` pointing to an installed Playwright module, `QA_OUTPUT_DIRECTORY=docs/phase-03af1`, and `node docs/phase-03a/browser-review.mjs`. `CHROME_PATH` can override the Windows Chrome executable. The tests require free loopback ports 3316/3317.

**Not verified:** live Laravel deployment integration, real account/financial data, physical devices or production infrastructure. Local green gates and isolated UI checks do not claim those were exercised.

## J. Phase 03B readiness

The exact Donations grant types now parse safely and have complete metadata. Only the Phase 03A project-view screens exist. Project/category CRUD and media operations are still unimplemented.

- Projects: `donations.projects.view` is independently required for GET/list/detail; `donations.projects.manage` for create/patch/lifecycle/media writes. Manage alone cannot enter the existing read-only pages.
- Categories: `donations.categories.view` is independently required for list/detail or a real category selector; `donations.categories.manage` for create/patch/delete. Neither category key opens the Donations project screens by itself.
- Media: existing project attachment/reorder/cover/detach requires `donations.projects.manage`. Existing gallery listing/upload/file/delete is separately guarded by `gallery.manage`; attaching an asset owned by another actor also requires that gallery authority. Read/view requirements remain separate.
- Preserve the Phase 03A report's actual endpoint/envelope/resource constraints and its unresolved backend sort/reference-update findings when designing 03B. No refund action, financial counter or implicit manage/view relationship should be added.
- The strict frontend enum still intentionally excludes other unintegrated non-Donations backend domains. This follow-up aligns the complete source-defined Donations subset, not the entire CMS catalog.

## K. Final verdict

**COMPLETE — permissions safely aligned and the required shared release gate is green.** All twelve backend-defined Donations grants are recognized without wildcard parsing, automatic grant changes, implicit view permissions or unimplemented navigation. All ten inherited failures are safely corrected; all 1,096 tests pass, together with lint, TypeScript, build and local browser checks. Phase 03A behavior is preserved. Phase 03B, backend/public changes, financial operations, commit and deployment were not performed.
