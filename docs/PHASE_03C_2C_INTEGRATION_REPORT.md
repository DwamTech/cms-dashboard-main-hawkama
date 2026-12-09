# Phase 03C-2C — Real Integration Acceptance

Date: 2026-10-24 (Africa/Cairo). Verdict: **PARTIAL**. Actual Laravel/isolated SQLite HTTP acceptance was executed. **MySQL acceptance is NOT VERIFIED.** This report does not certify deployment or payment processing.

## A. Environment Preflight

Preserved all uncommitted work through Dashboard 03C-2B and Backend 03C-2A/F1. Read applicable dashboard/public instructions, the requested preceding reports, actual API resources/controllers, auth/permission/session code, storage/provider configuration and installed Next.js documentation. No reset, branch switch, commit, push or deployment occurred.

The operational backend configuration identifies `APP_ENV=local`, MySQL on loopback and database `cms_dashboard`, with SMTP configured and Payments/Paymob disabled. It was inspected without emitting credentials and was never selected for integration queries, migrations or writes. No cached backend configuration was present. Existing servers on 3000 and 3016 and MySQL on 3306 were left alone.

The existing `.env.testing` identifies `donations_concurrency_test`. A **read-only** PDO preflight confirmed the connected database, 222 tables and grants restricted to that test schema. The database was already populated; exclusive disposable ownership could not be established. No customer/application rows were read there, no migrations/fixtures/tests/EXPLAIN were run there and no MySQL data was changed. See [mysql-preflight.json](phase-03c2c/mysql-preflight.json).

A new `exclusive.sqlite` file was created with exclusive-create semantics in a uniquely named temporary directory. Before ordinary `migrate --force`, the harness verified `APP_ENV=testing`, exact SQLite file identity/containment and an empty schema. It did **not** use `migrate:fresh`, `db:wipe` or a seeder against an existing database. Separate public/private storage, sessions, cache and compiled views were created. Operational environment files, storage, uploads and configuration cache were not used.

Laravel source was copied to that directory and its existing Composer dependencies reused. App autoload paths were remapped to the snapshot and checked by reflection. Next source snapshots used separate build directories and shared installed dependencies. The only snapshot Next configuration addition was a common Turbopack filesystem root for dependency junctions; CSP/header policies were retained. [source-comparison.json](phase-03c2c/source-comparison.json) compares 3,001 source files against the running snapshots, with zero mismatches after the public correction.

Runtime versions: PHP 8.4.24, Composer 2.10.2, Laravel 12.43.1, Sanctum 4.2.1, Node 24.19.0; Dashboard Next 16.2.12/React 19.2.4; public Next 16.4.2/React 19.3.1. [sqlite-preflight.json](phase-03c2c/sqlite-preflight.json) records the isolated target and effective configuration. The later [financial-audit.json](phase-03c2c/financial-audit.json) confirms the correctly nested Paymob flag.

After acceptance, all owned ports 3380–3384 were confirmed closed. The disposable database, storage, accounts, credentials/keys and both temporary source/build snapshot roots were removed. Dependency junctions were removed without traversal before deleting the verified disposable directories; operational dependencies remained present. See [disposal-results.json](phase-03c2c/disposal-results.json). Reproduction requires a fresh `prepare.mjs` run.

## B. Admin Account Verification

No operational account was queried or reset. The empty isolated database received eight synthetic `User` records through Eloquent, using its password hashing cast: active ordinary admin; delegated project view/manage; category view only; category manage only; donor view only; donation view only; both donor/donation reads; and an active editor without grants. Delegated accounts had exact grants, never wildcard permissions. The admin used the existing ordinary policy.

Generated credentials, Sanctum tokens and application/session keys were kept in private temporary runtime files, outside repositories and reports. Actual Dashboard form login called its existing BFF and Laravel `/api/dashboard/login`; `/api/dashboard/me` verified the current actor. Browser evidence uses synthetic labels and contactless donor details. A separate synthetic contact fixture tested minimization without capturing its contact fields in screenshots.

## C. Runtime Topology

| Component | Actual origin / isolation |
| --- | --- |
| Laravel HTTP kernel | `http://127.0.0.1:3380`, copied real application, new SQLite file |
| Dashboard | `http://127.0.0.1:3381`, production Next build, backend `/api` base |
| Public frontend | `http://127.0.0.1:3382`, production Next build, real Laravel origin |
| Missing-currency Dashboard | `http://127.0.0.1:3383`, same production build, currency unset |
| Mismatched-currency Dashboard | `http://127.0.0.1:3384`, same build, test-only USD setting |

The Laravel test router dispatches actual requests through Laravel's HTTP kernel and existing middleware/controllers/resources. It serves only the snapshot public storage directory, with canonical-path containment checks. It does not synthesize API responses, replace auth or provide a financial mutation proxy. Laravel's outbound HTTP client rejects stray requests; mail uses `array`, logging uses the null channel, Payments/Paymob/fake gateway/reconciliation/scheduler flags are disabled. No queue worker, scheduler or provider process ran.

Dashboard BFFs retain their same-origin protections and server-side authenticated Laravel calls. The existing `cms_session` carries the session credential in an HttpOnly, SameSite=Lax, Secure cookie in production mode; it is not exposed to JavaScript or page props. Chrome accepted that cookie on trusted loopback HTTP. **This does not prove HTTPS, real-host Secure/SameSite behavior, TLS termination, cross-site deployments or reverse-proxy headers.** Those require staging with the intended domains/TLS topology.

## D. Laravel Integration

[http-results.json](phase-03c2c/http-results.json) contains **97 passing real HTTP assertions**, recording actor labels, methods, fixed paths, expected/actual statuses and cache flags, without credentials or response bodies.

Executed actual login/current-actor requests; project/category/Gallery/donor/donation read permission matrices; category/project creation; project PATCH and persisted retrieval; publish/pause/resume; Gallery multipart upload; image attach/cover/reorder/detach; donor list/detail; global records/list/detail and donor-scoped list/detail. Accepted writes returned their exact 201/200/204 acknowledgements. A project edit uses **PATCH**, not PUT.

Unauthenticated Admin reads returned 401; wrong delegated grants returned 403. Donation-view did not grant donor detail; donor-view did not grant contribution history. Scoped cross-donor lookup returned Laravel 404 with no global fallback. Missing record returned 404, invalid date pairing 422 and an invalid bearer token 401. A non-owner project manager's attempt to attach the admin-owned Gallery asset returned 422. Additional actual category checks prove manage-only can create but cannot read, while view-only cannot create.

Global records had decimal-string ids/donor ids/amounts, bounded pagination and no donor contact enrichment. Per-page-one reads returned distinct, stable rows; exact UTC-day filters included `2026-10-24 23:59:59` and excluded the adjacent day. `9007199254740993` minor EGP units survived persistence/JSON exactly. A separately inserted synthetic record with **id `9007199254740993`** also survived actual HTTP and Dashboard detail navigation without numeric rounding.

The complete sanitized trace contains **1,175 Laravel API requests**, including intermediate harness attempts and shared-shell reads; it is not a count of distinct acceptance tests. [http-summary.json](phase-03c2c/http-summary.json) records actual status counts and zero unexpected write routes. The single 405 came from the harness's initial PUT probe before correcting it to the documented project PATCH method. [laravel-http-sanitized.jsonl](phase-03c2c/laravel-http-sanitized.jsonl) retains method/path/status only.

No donation-intent, reservation, cancellation, checkout, payment, reconciliation, refund or settlement endpoint was invoked. A missing public receipt probe returned 404; it does not certify access to an existing receipt. Receipt ownership/capability checks were inspected, not bypassed or exercised with a fabricated Admin credential. No receipt was created.

## E. Dashboard Integration

Chrome used actual Dashboard login/session/BFFs and Laravel, at 1440×1000 and 390×844. Category and project creation were submitted from the existing forms. Persisted target `123.456 KWD` was `123456` minor units. Project content editing was verified by a separate Admin GET. Acceptance dates entered as Cairo wall time were accepted by Laravel. Publish, pause and resume used the shared confirmation dialog and actual lifecycle endpoints.

Real image selection/attachment used the existing media form. Three small GD-generated PNG files were uploaded through Laravel's Gallery contract to its real isolated public disk. Actual cover change, complete image ordering, project resource mapping and attachment-only removal were verified over HTTP. After removal the original Gallery record and public file remained available. A tiny WebM was encoded by Chrome, uploaded to Gallery, selected in the Dashboard and attached as video. No customer asset or shared operational file was touched.

Actual donor directory/detail/history and global/scoped record pages rendered against persisted synthetic data. EGP/KWD/JPY/BHD displays retained independent currencies and exact minor-unit arithmetic. The >2^53 record locator rendered at its unchanged string URL. Dates use Cairo display while filter dates retain UTC semantics. Independent donor navigation and forbidden routes were exercised with delegated actors. Missing/invalid sessions redirected to login, and expiring an actual persisted Sanctum token also caused login redirection.

[cairo-time-results.json](phase-03c2c/cairo-time-results.json) additionally asserts the actual `23:59:59Z` record timestamp renders as the following Cairo calendar day in authenticated Dashboard detail.

## F. Public Frontend Integration

Real public API reads and production Next rendering verified homepage, published listing, category filter, project detail, exact KWD funding target/zero collected display, cover/gallery images and decoded synthetic WebM. Published project detail returned 200; after pause Laravel returned 404 and the frontend omitted the project; resume restored visibility. The image origin matched the Dashboard URL trust and build-time CSP. No wildcard/CDN trust or proxy relaxation was added.

Eleven additional small synthetic projects were created/published through approved Admin endpoints to make public pagination real. Page-two API records differed from page one and the public frontend rendered page two at both widths. This is pagination evidence, not a performance/load claim.

**Integration correction — nullable category.** Laravel's loaded absent category relationship serializes as `category: null`. The public parser required an object with nullable fields, so one uncategorized project rejected the entire page despite Laravel HTTP 200. The mixed first-page response reproduced the failure; page two containing only categorized projects could still render. The correction normalizes an explicit null relationship to the existing presentation shape `{id:null,name:null,slug:null}`, and collection parsing now uses the parsed items. Missing/malformed non-null categories and unsafe money still fail closed; no category identity or financial value is invented.

Changed only `donations-frontend/src/features/projects/data/contract.ts` and two added tests in `tests/contracts.test.mjs`. The existing dirty `next-env.d.ts` was preserved. [category-contract-results.json](phase-03c2c/category-contract-results.json) feeds the same real HTTP payload to the original HEAD parser and corrected parser, asserts the original rejection/corrected acceptance and unchanged financial fields, then checks actual corrected public HTML. The corrected frontend was rebuilt and restarted before continued browser acceptance. Checkout/payment/receipt code was unchanged.

## G. Currency

The disposable Laravel process was deliberately configured for KWD. Bootstrap read **effective** `config('donations.currency')` before the Dashboard received `DONATIONS_PROJECT_CURRENCY=KWD`. The value was not inferred from a source default or local geography. Actual project creation/persistence and public display proved three-decimal minor-unit conversion.

Actual production Dashboard variants, against the same Laravel instance, proved: missing currency disables project creation; a USD/KWD mismatch disables target editing while content remains editable. Foreign-origin POSTs returned 403 in both variants at both widths. Historical record currencies remain readable. See [security-currency-results.json](phase-03c2c/security-currency-results.json).

## H. Database Acceptance

**SQLite: real HTTP verified.** A new file-backed database supported persistent application requests, safe synthetic fixtures, exact signed 64-bit integer storage above JavaScript's safe range, deterministic fixture pagination and donor scoping. This differs from PHPUnit's separate SQLite `:memory:` regression databases.

**MySQL: NOT VERIFIED.** Restricted credentials and the schema name were verified read-only; the populated schema could not be established as disposable/exclusive. No MySQL application/concurrency subset, unsigned BIGINT ceiling test, EXPLAIN, query-plan/index review or contention test ran. SQLite results do not establish InnoDB locking, MySQL driver serialization, unsigned full-range behavior, concurrent page consistency or reservation/cancellation race invariants.

Synthetic donation states are fixture inputs only. The confirmed/converted BHD record is not evidence of a payment or settlement. [financial-audit.json](phase-03c2c/financial-audit.json) records zero payment/transaction/outbox/refund/reconciliation/reservation/ledger/receipt/capability rows and zero collected/reserved project counters.

## I. Security

Actual independent actor matrices returned 401/403 before unauthorized resources were supplied. Browser pages retained private/no-store, no-referrer and noindex metadata. Feature links/route guards remained unchanged. Actual persisted token expiry and invalid/missing sessions failed closed. Foreign-origin Dashboard mutation probes returned 403 without a project write.

[privacy-results.json](phase-03c2c/privacy-results.json) verifies an independently authorized donor detail can read the synthetic contact fixture, donation-view alone receives 403, directory/global-record HTML omits those contacts, login response bodies omit tokens/passwords, and rendered HTML/app storage contain no generated credentials or session tokens. No screenshot includes that contact fixture's detail. The session credential is transported only by the existing HttpOnly cookie/server authorization convention; no bearer value appears in saved evidence.

No new application API route, generic proxy, financial authority or receipt shortcut was introduced. The QA HTTP logger records method/path/status only, excluding query strings, headers and bodies. This deliberately avoids reference/contact query logging in QA; it **does not** certify production reverse-proxy/CDN/APM/Laravel redaction, retention or staff access. GET filters remain visible in browser history. Existing receipt ownership/capability authority remains separate and requires its own acceptance.

## J. Browser Tests

Evidence is explicitly labeled **Real Laravel + isolated SQLite** in [browser-results.json](phase-03c2c/browser-results.json), [security-currency-results.json](phase-03c2c/security-currency-results.json), [public-pagination-results.json](phase-03c2c/public-pagination-results.json) and [privacy-results.json](phase-03c2c/privacy-results.json). No route fulfillment, mock API or response substitution was used for these cases.

All eight final acceptance manifests pass. The deduplicated **81-screenshot** inventory, hashes, topology labels and generated-secret scan result are in [evidence-summary.json](phase-03c2c/evidence-summary.json). [final-visual-results.json](phase-03c2c/final-visual-results.json) reruns both public pages and actual Dashboard storage previews at both widths against the corrected public build. No browser page errors or document overflow occurred in the main acceptance run.

Intermediate `browser-attempt-*.json` files retain harness failures: duplicate category option selection after a prior probe; datetime fill normalization; nested BFF envelope interpretation; inherited donor not-found wording; login/streamed redirect timing; and a checkpoint helper scope. The uncategorized-project listing failure was an application contract defect, corrected as described above. Checkpoint continuation reused already-verified desktop/mutation captures and then completed remaining cases; it did not relabel failed steps as passing.

Representative real-stack captures:

- [Desktop project creation](phase-03c2c/1440-project-created.png)
- [Mobile project creation](phase-03c2c/390-project-created.png)
- [Desktop public media/funding](phase-03c2c/1440-public-media.png)
- [Mobile public media](phase-03c2c/390-public-media.png)
- [Mobile persisted large-id detail](phase-03c2c/390-donation-persisted-large-id.png)
- [Desktop cross-donor refusal](phase-03c2c/1440-scoped-cross-donor.png)
- [Missing currency](phase-03c2c/390-currency-missing.png)
- [Mismatched currency](phase-03c2c/390-currency-mismatch.png)
- [Actual token expiry](phase-03c2c/390-expired-laravel-token.png)
- [Public second page](phase-03c2c/390-public-page2.png)
- [Corrected mixed-category desktop listing](phase-03c2c/1440-corrected-public-page1.png)
- [Actual mobile storage preview](phase-03c2c/390-real-storage-cover.png)

Desktop public media/funding, Dashboard media and mobile evidence were visually reviewed. Shared Dashboard shell scrolling means screenshots capture the visible pane. Viewport checks do not certify physical devices, all codecs or exhaustive accessibility.

## K. Regression Tests

| Fresh executed check | Actual result |
| --- | --- |
| Dashboard full JSON test run | **1,600 passed**, 0 failed, 207 files |
| Dashboard baseline occurrence/name/status comparison | **All 1,600 retained/passing**, no missing/changed originals |
| Dashboard typecheck | PASS |
| Dashboard lint | PASS, same three inherited warnings |
| Isolated Dashboard production build | PASS |
| Explicit top-level SQLite Donations files | **163 passed, 1,418 assertions** |
| Explicit top-level Payments files | **208 passed, 1,109 assertions** |
| Public frontend baseline | **97 passed** before correction |
| Corrected public frontend full suite | **99 passed**, including two new category-contract regressions |
| Public typecheck/lint | PASS after correction |
| Corrected public production build | PASS |
| Existing public `test:routes` | PASS; **synthetic upstream regression**, not real integration evidence |
| Harness PHP syntax/Pint | PASS for scoped helper files |
| Composer `validate --no-check-publish` | PASS, same two dependency-constraint warnings |
| All three repository whitespace checks | PASS |

Dashboard warnings remain the Gallery mapper/join-applications unused variables and tourism image warning. Composer warnings remain exact `league/iso3166` and unbounded `spatie/laravel-backup` constraints. No test, rule, permission or financial assertion was weakened. No whole-CMS PHP suite or MySQL/concurrency subtree was selected.

Evidence: [test-results.json](phase-03c2c/test-results.json), [full-tests.json](phase-03c2c/full-tests.json), [donations.xml](phase-03c2c/donations.xml), [payments.xml](phase-03c2c/payments.xml), [public-tests.xml](phase-03c2c/public-tests.xml), [Dashboard build](phase-03c2c/cms-dashboard-build.txt), [corrected public build](phase-03c2c/public-corrected-build.txt).

Reproduction from the workspace root: run `node cms-dashboard/docs/phase-03c2c/prepare.mjs`, then `run-stack.mjs` in a separate terminal. Once ready, run `http-review.mjs` **before** adding additional fixtures. Use `node cms-dashboard/docs/phase-03c2c/runtime-action.mjs large-id` and its `privacy` action to create the supplemental isolated fixtures. Start `start-variants.mjs` in another terminal; run `browser-review.mjs`, `security-currency-review.mjs`, `privacy-review.mjs`, `public-pagination-review.mjs`, `category-contract-review.mjs`, `final-visual-review.mjs` and `source-review.mjs` sequentially. `category-contract-review.mjs` compares current/HEAD parsers while this correction remains uncommitted. `runtime-action.mjs audit` saves the guarded financial audit and sanitized trace; `runtime-action.mjs stop` requests shutdown, followed by `dispose-runtime.mjs` after owned processes exit. Playwright is external via `PLAYWRIGHT_MODULE`; `CHROME_PATH` optionally identifies Chrome. Ports 3380–3384 must be free. Private runtime JSON supplies generated credentials; never copy it into evidence. Recreate the whole disposable environment for a new acceptance run.

PHP regression selection is deliberately **nonrecursive**: enumerate `Get-ChildItem -LiteralPath tests/Feature/Donations -File -Filter '*Test.php'` and the corresponding Payments directory, then pass those explicit filenames to PHPUnit with `--do-not-cache-result --log-junit`. Do not replace this with directory recursion and an assumed MySQL exclusion. `compare-tests.mjs` reproduces the Dashboard baseline comparison.

## L. Blocking Issues

1. **MySQL gate:** obtain an explicitly exclusive disposable schema/test account, restricted grants and acknowledgment, or establish exclusive disposal authority for a suitable empty test schema. Verify every worker/manual connection before migrations or tests. Then execute exact integer/serialization, ordering/pagination, scoped ownership, representative EXPLAIN and relevant reservation/cancellation race checks. Do not reuse `cms_dashboard` or assume the existing populated test schema is available. No new migration/index is proposed here.
2. **Deployment topology:** verify real-domain TLS/Secure/SameSite behavior, trusted proxy/origin settings, production media/CSP alignment and log/cache redaction. Loopback Chrome behavior is insufficient for those claims.
3. **Performance/concurrency:** local tiny SQLite fixtures do not establish production query plans, lock behavior, concurrent pagination or large Gallery catalog performance.

The discovered nullable-category integration defect is repaired within the existing read contract and covered by tests/real HTTP. No unresolved financial rule was changed. No later phase was started.

## M. Production Readiness

The three real applications were exercised with disposable local data and actual auth/storage, extending prior synthetic-only acceptance. The public parser correction is reviewable and undeployed. Operational customer data, environment files, Payments/ledger/receipt services and security/header policies were preserved.

Production approval remains open for MySQL, intended HTTPS topology, operational privacy/log/cache controls, concurrency/performance and physical-device/accessibility checks. Receipt administration still requires its separately approved backend permission/contract/audit policy. Project visibility and synthetic record states do not establish financial processing readiness.

## N. Final Verdict

**PARTIAL for Phase 03C-2C.** Real Laravel + isolated SQLite integration was executed across Dashboard and public frontend, with exact money/locators, independent authority, actual Gallery storage and a corrected nullable-category contract. Required local regression gates passed. **MySQL NOT VERIFIED** prevents the requested overall COMPLETE verdict. No operational record/file mutation, real payment/provider call, commit, push or deployment occurred.
