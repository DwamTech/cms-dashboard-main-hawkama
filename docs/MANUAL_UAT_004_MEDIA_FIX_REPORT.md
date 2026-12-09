# MANUAL UAT-004-F2 — Secure Project Media Delivery

Date: 2026-10-25 (Africa/Cairo). Verdict: **PARTIAL**.

The secure delivery implementation is in place. The original uploaded PNG now returns real image bytes, and actual Chrome decodes it on the public listing and details at 1440px and 390px, including refresh. Authenticated Dashboard browser acceptance remains pending an existing authorized session/credentials file. The full Dashboard suite also retains four failing permission-contract tests from the earlier authentication change; those tests and that authentication implementation were not modified in F2. Therefore this report does **not** mark UAT-004 FIXED.

The earlier F1 investigation is preserved below as historical evidence. Its blocked verdict and proposed storage link are superseded by this F2 design; no broad storage link was created.

## A. Root cause and original evidence

Existing project: `UAT-WATER-001`, project id 1, cover attachment id 1 / UUID `93fc552d-0e75-45c3-8ceb-5931c2dd4f6a`, Gallery image `Arabic EdTech Brand Identity Board.png`.

The file existed, was correctly attached and selected as cover, and its original direct `/storage/gallery/images/...png` URL returned **403 HTML**, `text/html; charset=utf-8`, **6,659 bytes**. Chrome reported `ERR_BLOCKED_BY_ORB`, and the picker showed its load-error fallback. Gallery succeeded through its authenticated file endpoint.

`public/storage` is absent, so the direct URL falls through the development router to Laravel's signed private-local-file route. Linking the entire public disk is unsafe: it also contains identity/support/application attachments. No link, static alias, upload copy, file move or data workaround was used.

## B. Final secure delivery design

| Consumer | File GET contract | Disclosure checks |
| --- | --- | --- |
| Public project image/video | `/api/public/donation-project-media/{media}/file` on Laravel | Actual attachment exists and its own project matches the existing public visibility scope |
| Dashboard attached image/video | Dashboard `/api/donations/projects/{project}/media/{media}/file` → Laravel `/api/admin/donation-projects/{project}/media/{media}/file` | Server-only Sanctum session; active dashboard actor; exact `donations.projects.view`; matching project/attachment |
| Gallery and picker | Existing Dashboard `/api/gallery-media/{asset}/file` → existing authenticated Laravel Gallery endpoint | Existing independent `gallery.manage` authority |

The public visibility condition remains exactly the existing `status = published` policy. It was extracted into `DonationProject::scopePubliclyVisible` and is shared by public listing, public detail and the public file endpoint. No acceptance-date, publication, financial or lifecycle semantics were added. Draft, paused, closed, archived, missing and detached media fail public disclosure checks. Existing media ordering/cover selection and JSON field shapes remain unchanged.

Both new attachment file endpoints use the same `DonationProjectMediaFile` validator. It accepts only the configured **local** public disk, approved image/video type and exact MIME allowlists, and generated filenames directly under `gallery/images/` or `gallery/videos/`. It rejects unrelated prefixes, traversal/encoded traversal, backslashes, unsuitable extensions, missing/unreadable files, incorrect metadata/content MIME and canonical paths escaping the Gallery directory through symlinks/junctions. MIME is checked against actual `finfo` detection; the explicit M4V/MP4 alias preserves that supported video case. No external URL or request-provided file path is used. Raw storage paths remain absent from project media responses.

## C. Public and Admin authorization/cache boundaries

Public resources now emit the scoped public attachment endpoint. Admin resources emit the project-scoped authenticated endpoint. Dashboard URL handling converts only the approved backend Admin route/origin to its fixed same-origin BFF route. The BFF accepts bounded positive decimal identifiers, rejects redirects, uses its configured backend only, and does not expose Sanctum credentials. Its upstream authorization remains entirely in Laravel. A project viewer does not need `gallery.manage` to view an existing attachment; catalog selection still does.

Public successful responses use **`private, no-cache, max-age=0, must-revalidate`**, ETag validation and `nosniff`. Authorization and visibility run before conditional 304 handling. Shared caches cannot reuse the file as a public cached object. Admin file/BFF responses are **`private, no-store`**. No positive public freshness lifetime was introduced. As with any downloaded media, already received bytes cannot be remotely revoked; new/conditional requests recheck visibility.

CSP and authorization middleware were not weakened or edited. No generic URL/path proxy or external-host allowance was added.

## D. Files and API contracts changed

Backend:

- `app/Modules/Donations/Http/Controllers/DonationProjectMediaFileController.php` — new public/Admin file handlers.
- `app/Modules/Donations/Services/DonationProjectMediaFile.php` — shared constrained file validation and binary response.
- `app/Modules/Donations/Http/Resources/DonationProjectMediaResource.php` — scoped URLs; unchanged resource field shapes.
- `app/Modules/Donations/Models/DonationProject.php` — shared existing public-visibility query condition.
- `app/Modules/Donations/Http/Controllers/DonationProjectController.php` — reuse that condition. Pint also expanded the previously compressed formatting; create/update/financial/lifecycle rules are unchanged.
- `routes/api.php` — two named GET/HEAD routes; existing uncommitted routes preserved.
- `tests/Feature/Donations/DonationProjectMediaFileTest.php` — eight new security/file-delivery tests.

Dashboard:

- `src/app/api/donations/projects/[id]/media/[mediaId]/file/route.ts` — new fixed attachment BFF.
- `src/features/donations/project-media/media-file.core.ts` — bounded identifiers, authenticated upstream stream and Range forwarding.
- `src/features/donations/project-media/media-file.test.ts` — new BFF, stream-lifetime and URL-security tests.
- `src/features/donations/project-media/media.contracts.ts` — recognize fixed authenticated preview routes and map approved backend Admin endpoints.
- `src/features/donations/project-media/media.repository.ts` — picker previews reuse the existing Gallery BFF.
- `src/features/donations/project-media/media.test.tsx` — update the picker contract expectation to the authenticated Gallery URL.
- `src/features/donations/project-media/media.server.test.tsx` — cover preview mapping regression.
- `src/features/donations/projects/projects.server.ts` — preserve approved same-origin attachment BFF URLs in detail presentation.
- `src/features/donations/projects/projects.server.test.tsx` — detail preview mapping regression.

Public frontend: **no source change required**; its existing unoptimized Image consumer accepts the new URL, and its nullable-category fix remains intact.

Evidence/documentation:

- This report.
- `docs/uat004f2/verify-media.mjs`, `browser-results.json`, and four public image screenshots at 1440px/390px.
- `docs/uat004f2-dashboard-tests.json`, `uat004f2-donations.xml`, `uat004f2-payments.xml`, `uat004f2-private-docs.xml`.

## E. Sensitive-document denial verification

No `public/storage` link or equivalent mapping exists. The new endpoint resolves **DonationProjectMedia**, never an arbitrary Gallery or support-document id/path. It does not enumerate or publicly expose unrelated Gallery records.

Real local unauthenticated GETs to the new public endpoint with unknown and forbidden-category locators (`support_requests`, `public-requests`, `institutional_requests`, encoded traversal) returned **404**. Unauthenticated Admin attachment, Dashboard attachment-BFF and Gallery-BFF requests returned **401**. No actual private document was fetched, copied or opened.

Isolated SQLite tests additionally create valid PNG fixture files under support/application/institutional prefixes and assert that even an attachment pointing at those existing files returns 404. Tests cover wrong disk, wrong parent project, nonpublic projects, missing/detached attachment, missing file, unsupported MIME, HTML disguised as PNG, traversal, metadata/content mismatch and a real **Windows directory-junction escape**. The junction fixture is confined to a temporary fake test disk; it creates no mapping in the UAT application's public directory. All eight new backend tests pass without skips in the final run.

The existing Gallery and authenticated private-document regression selection also passes (12 tests). Existing file deletion/detachment services were not changed.

## F. Gallery, Dashboard and Public Frontend results

| Screen/check | Fresh result |
| --- | --- |
| Existing Gallery thumbnail/preview | Existing authorized delivery retained; backend Gallery regression passes; actual signed-in browser check pending |
| Project media picker preview | Uses the Gallery BFF; focused mapping/permission tests pass; signed-in browser check pending |
| Dashboard project media cover | Maps the authenticated attachment BFF; backend view-only/parent tests pass; signed-in browser check pending |
| Dashboard project detail | Maps the same authenticated BFF; focused server test passes; signed-in browser check pending |
| Public project card | Actual original PNG decoded at both widths and after refresh |
| Public project details | Actual original PNG decoded at both widths and after refresh |

No existing administrator password, account, session or token was replaced or created. An existing Playwright session/credentials-file path was requested through the conversation, without requesting secret contents. None was available during this run. No browser response was mocked, session fabricated, or authorization bypassed to claim Dashboard acceptance. The browser harness supports `UAT_BROWSER_SESSION` (existing Playwright storage state) or `UAT_CREDENTIALS_FILE` (local JSON with `identity` and `password`), reads secrets locally, and does not write them into reports/screenshots/logs. Its optional Dashboard branch selects the existing item for preview only; it never submits attachment, upload, detach, publication or financial actions.

## G. Actual HTTP, MIME, hash and browser decoding

Verified file URL:

`http://127.0.0.1:8000/api/public/donation-project-media/1/file`

- HTTP **200**, no redirect.
- Content-Type **`image/png`**.
- Returned bytes **1,573,697**.
- PNG signature **`89504e470d0a1a0a`**.
- Returned and on-disk SHA-256 both **`8dba7d1c803540156c9865e398f4228786df78a04d848752dfee196ab0f6d041`**.
- Actual Chrome `HTMLImageElement.decode()` succeeds; natural dimensions **1448 × 1086**.
- **Eight** successful public decode checks: listing/detail × 1440/390 × initial/refresh.
- **Zero** relevant image-request failures or CSP/mixed-content/ORB console violations captured by the harness.

See [browser-results.json](uat004f2/browser-results.json), [desktop card](uat004f2/1440-public-card.png), [desktop detail](uat004f2/1440-public-detail.png), [mobile card](uat004f2/390-public-card.png), [mobile detail](uat004f2/390-public-detail.png). These are screenshots of the actual rendered image elements, not fallback elements. The mobile card screenshot was also visually inspected. Dashboard decoded-check count is explicitly **zero**, not inferred from public success or automated tests.

## H. Focused and regression tests

Fresh final results, separate from historical baselines:

| Gate | Result |
| --- | --- |
| Backend Donations, explicit nonrecursive `tests/Feature/Donations/*Test.php` selection | **171 passed**, 1,494 assertions, no skips |
| Backend Payments, explicit nonrecursive `tests/Feature/Payments/*Test.php` selection | **208 passed**, 1,109 assertions |
| Backend Gallery + individual-support + join-application admin regression | **12 passed**, 82 assertions |
| Dashboard focused media and project-server tests | **157 passed** in 4 files |
| Dashboard full suite | **1,626 passed / 4 failed**, 1,630 total |
| Dashboard TypeScript | Passed |
| Dashboard ESLint | No errors; 3 existing warnings in Gallery mapper, join-application BFF and Tourism view |
| Dashboard production build | **Passed final build**, including compilation, TypeScript and route generation. One sandboxed attempt failed downloading the existing Cairo font; the network-authorized retry passed without font/configuration changes |
| Backend PHP syntax checks | Passed for all seven changed/new PHP files including routes and tests |
| Pint | Passed for six implementation/model/controller/resource/test files; the already-dirty large routes file was not globally reformatted |
| Laravel route list | Both named GET/HEAD file routes registered |
| Backend and Dashboard `git diff --check` | Passed |
| Public frontend unchanged consumer regressions | **99 passed**; TypeScript, ESLint and route checks passed |

All Laravel test applications use forced **SQLite `:memory:`**, guarded by `Tests/TestCase` before RefreshDatabase, with a distinct temporary `LARAVEL_STORAGE_PATH` for regression runs. PHPUnit's internal schema setup affects only that memory database, never the human UAT MySQL database. No operational migration, seeder, cleanup, MySQL concurrency subtree, financial endpoint or production database test was run.

The four full-Dashboard failures are in `src/features/donations/donations-permissions.security.test.tsx`: rejection expectations for `donations.reports.view`, `donations.reconciliation.resolve`, `donations.*`, and `unknown.manage`. The earlier session-validator change filters unknown grants instead of rejecting the actor, conflicting with those existing tests. F2 changed neither authentication implementation nor those tests. These failures are reported openly; no test was disabled or relaxed to hide them, and this full suite is not called green.

## I. Human UAT state preservation

Reconfirmed effective local configuration: Laravel `127.0.0.1:8000`, Dashboard `localhost:3016`, public `localhost:3000`, MySQL `cms_dashboard`, public root `DwamCMS/storage/app/public`. Configuration was bootstrapped read-only without opening a database connection for that check. Live API/browser requests perform normal reads; existing visit/session middleware may perform its normal request bookkeeping.

The original six PHP/Next launcher/server process ids from F1 remain running: PHP 15024/14852; Dashboard 24484/27604; public 24480/28840. No service restart occurred. Next build's installed cleanup explicitly excludes its live `dev` directory; the dev services were preserved.

Final real project detail GET is 200: project id 1, reference `UAT-WATER-001`, category id 1, EGP target **2,500,000 minor units**, collected **0**, remaining **2,500,000**, same cover id/UUID, zero additional gallery/video associations. Original upload hash is unchanged. No reupload, duplicate attachment, token creation, account change, publication action or financial action was submitted. No broad storage link was created. Existing uncommitted work was preserved. No commit, push, deployment or cleanup occurred.

## J. Video compatibility

The approved image and video resource shapes remain intact. Backend delivery uses Symfony `BinaryFileResponse` for Range/HEAD support. Tests use a tiny genuine VP8 WebM generated by Chrome MediaRecorder and verify **206**/Content-Range for public and Admin endpoints and **416** for an unsatisfiable explicit range. The Dashboard BFF forwards Range/If-Range, preserves 206 and valid 416 Content-Range, streams the response, and rejects redirects and unapproved content types.

A connection/header timeout is cleared after headers arrive, so it cannot terminate a long video body merely because playback takes more than ten seconds; a focused test covers that behavior. Actual human UAT contains no video attachment, so real browser playback of an existing human video is **not verified**. No video fixture was uploaded to the live environment to manufacture acceptance.

## K. Separate sensitive-storage remediation recommendation

This is a future security work item, **not performed here**:

1. Inventory support identity/passport uploads, qualifications, CVs, recommendations, institutional documents, job/member/volunteer attachments, workflow receipts/reports and other potentially sensitive categories. Classify intended disclosure with the owners; do not assume fixtures or a disk label make files public.
2. Store **new** sensitive uploads on a dedicated private disk outside web/static roots. Preserve existing exact authenticated permissions, ownership/scoping checks, no-store downloads and appropriate audit events. Keep donation receipt capability/ownership controls unchanged.
3. Design a separately approved existing-file migration with a complete record-to-file manifest, checksums, backup access controls, retention policy and audit trail. Verify every copy before switching references, handle retries/concurrent uploads, and plan rollback that restores references without exposing duplicates.
4. Review backups, retained copies, logs, deletion obligations and access auditing. Test denied/authorized downloads and failure recovery against disposable fixtures first. Do not create whole-disk public links as part of that migration.
5. Obtain **explicit approval before any existing-file migration, record update, move or deletion**. Keep the currently absent broad storage mapping as a protective boundary until separation is verified.

## L. Remaining limitations

- Signed-in Gallery/picker/Dashboard cover/detail browser checks at both widths remain pending an existing authorized local session or credentials file. The implementation and optional real-browser harness are ready; a test session was not created by database manipulation.
- The four preserved authentication-contract failures prevent an all-green Dashboard regression claim.
- This implementation deliberately targets the configured local Gallery disk; an object-storage/CDN deployment needs a separately designed approved delivery adapter. Keep the scoped authorization/visibility and private-cache boundaries.
- MySQL concurrency/integration qualification remains separately unverified. No disposable authority over `cms_dashboard` was assumed.
- No new production server, origin, CSP, database or static mapping configuration was applied.

## M. Verdict

**PARTIAL.** The secure source repair and actual public-image recovery are verified. The same project and original PNG remain usable, and the running environment is preserved. **Do not mark FIXED** until actual authorized Dashboard image decoding succeeds at both required widths and the outstanding Dashboard regression discrepancy is resolved or explicitly assessed. No claim of full real-browser acceptance is made.

---

# Historical F1 investigation (superseded by F2 above)

# MANUAL UAT-004-F1 â€” Project image investigation

Date: 2026-10-25 (Africa/Cairo).

**Latest verdict: BLOCKED by confirmed public-storage exposure concerns.** The follow-up safety inspection found identity-document and application attachments inside the proposed public link target. The whole-disk link was **not created**, as explicitly required by the follow-up instruction. Database disposability is no longer the reason for stopping. See sections E, F, H and K.

## A. Reproduction

Read-only inspection reproduced the failure against the existing human-created project `UAT-WATER-001`, project id 1, published, with existing cover attachment id 1 and Gallery asset id 1, `Arabic EdTech Brand Identity Board.png`. No replacement asset or duplicate attachment was created.

The exact public image GET returned **403**, `Content-Type: text/html; charset=utf-8`, 6,659 response bytes, no redirect. Its initial bytes were HTML (`3c21444f4354595045206874`), not a PNG signature.

Actual headless Chrome against `http://localhost:3000/projects`, at widths 1440 and 390, rendered the existing published project and its image failure fallback. Actual detail `/projects/1` also displayed the fallback; Chrome reported `net::ERR_BLOCKED_BY_ORB` for the exact storage URL. A placeholder was not counted as successful decoding.

## B. Root cause

The original file physically exists at:

`D:\Code\Donations\DwamCMS\storage\app\public\gallery\images\cFVGsTGMKMpEmoQolvlj2kdWCv0ICv2mBEXiMjjL.png`

It has MIME `image/png`, size **1,573,697 bytes**, and SHA-256:

`8dba7d1c803540156c9865e398f4228786df78a04d848752dfee196ab0f6d041`

The Gallery row and project association refer to that same path. Attachment disk is `public`, media type `image`, MIME `image/png`, sort order 0. The public API correctly selects it as cover. Neither a missing file nor a wrong association caused this failure.

**`DwamCMS/public/storage` does not exist.** The running PHP development server uses `DwamCMS/server.php`. That router serves existing files below `public` directly, otherwise it invokes Laravel. Laravel's configured private local disk has `serve=true` and registers `/storage/{path}` through `Illuminate\Filesystem\FilesystemServiceProvider`. `Illuminate\Filesystem\ServeFile` requires a valid signature for that private disk and returns 403 in this local environment. Without the public link, the unsigned public image request reaches this private-file route. Its HTML 403 response is not image data, and Chrome blocks it with ORB.

The successful Gallery workflow uses a different serving mechanism: `mapGalleryMediaItem` maps previews to dashboard `/api/gallery-media/1/file`, which forwards the session server-side to authenticated Laravel `/api/admin/gallery-media/1/file`. `AdminGalleryMediaController::file` streams the public-disk file directly. This path does not require the public storage link.

The project picker loads raw Gallery metadata through `GalleryMediaRepository`; it does not use Gallery's presentation mapper. Its valid PNG URL passes `mediaPreviewUrl`'s backend-origin and MIME checks. `MediaPreview` renders the unavailable-preview message when the image's `onError` sets `broken=true`. Here the direct public-storage GET fails. This is not evidence that the selector rejected the approved PNG URL.

## C. Affected layer

Live local storage-serving configuration. No demonstrated defect in project-media URL serialization, attachment, publication, or financial behavior. Correct product code must not be changed to compensate for the missing storage link.

## D. URL comparison

Both the Gallery model accessor (`asset('storage/'.$path)`) and project media resource (`Storage::disk('public')->url($path)`) produce:

`http://127.0.0.1:8000/storage/gallery/images/cFVGsTGMKMpEmoQolvlj2kdWCv0ICv2mBEXiMjjL.png`

Effective source configuration: `APP_URL=http://127.0.0.1:8000`, no `ASSET_URL`, public disk URL `http://127.0.0.1:8000/storage`. Neither host nor port normalization is needed. The dashboard CSP explicitly permits this exact backend origin; the public response inspected had no CSP header. Both project image components use unoptimized Next Image, so the failing request is direct to storage, not Next image optimization.

## E. Applied fix

**Not applied: the requested read-only exposure check failed.** The user clarified that the MySQL database must be preserved and authorized only a local standard link if the entire target could safely become public. No database operation is needed for that link, but the actual disk contents prevent safely creating it.

Fresh follow-up inspection established:

- No `public/storage` entry exists, including a conflicting directory or dangling link detectable in the parent listing.
- The configured link is exactly `DwamCMS/public/storage` â†’ `DwamCMS/storage/app/public`.
- The public root is an ordinary directory; the recursive inventory found **zero nested reparse points**.
- The effective application environment is `local`, with `APP_URL=http://127.0.0.1:8000`.
- `public` is a local disk with visibility `public`; `local` points separately to `storage/app/private` with signed serving enabled; `donation_receipts` points to `storage/app/private/donation-receipts` with private visibility. These separate roots would not be traversed by the proposed link.
- **However, sensitive attachment categories already exist within the public root itself.** `support_requests/identity_image_path` contains **44 files, all nonempty**. Other support attachment directories contain 44 qualification files, 44 CV files and 22 recommendation files, currently zero-length. `public-requests/job-applications` and `public-requests/volunteer-applications` each contain **22 nonempty files**. `institutional_requests` contains another 110 currently zero-length files.

Source inspection confirms the identity-document meaning of these paths. `API/IndividualSupportRequestController` writes identity uploads into `support_requests/identity_image_path` on the public disk. `AdminIndividualSupportRequestController` labels that field as identity card/passport and streams it with `Cache-Control: private, no-store, max-age=0`. Its download route requires `auth:sanctum`, `dashboard.actor` and `dashboard.permission:support_requests.manage`. `PublicVolunteerApplicationController` also stores identity images/personal photos under the public disk's application directory.

A standard link serves the **whole** disk, not just Gallery. It would create direct static paths to these attachments, bypassing the authenticated support-document download route. A disk's `visibility=public` setting does not establish that every existing file is appropriate for public exposure. File contents were not opened to inspect personal data; their provenance and synthetic status cannot be safely assumed.

Therefore **`php artisan storage:link` was not executed**. No alternate link, partial Gallery link, proxy, file move or application/configuration change was substituted. The user's instruction explicitly says to stop if exposure cannot be established as safe.

## F. Security

No CSP, origin allowlist, URL parser, SSRF protection, session cookie, authorization, receipt storage or private-disk signature behavior was changed. No generic proxy was added. Existing Gallery streaming remains authenticated. The proposed whole-disk link was rejected because public-disk contents include identity/application attachments; separate private receipt storage does not make those contents safe. No sensitive attachment was requested over HTTP or exposed by this investigation.

## G. Files changed

- `cms-dashboard/docs/MANUAL_UAT_004_MEDIA_FIX_REPORT.md` â€” this report only for this task so far.
- No backend or public frontend source/configuration changes.
- All existing dirty worktrees were inspected and preserved, including the public nullable-category correction and the earlier dashboard authentication changes.

## H. Tests

Fresh read-only checks:

- Live published project API HTTP 200; correct reference and existing cover attachment.
- Read-only SELECTs for the exact project, Gallery metadata and attachment; file existence, MIME, size and SHA-256.
- Exact storage asset GET: HTTP 403 HTML; no redirect.
- Actual Chrome project listing at 1440 and 390: published project present, image fallback present, no successfully decoded cover.
- Actual Chrome project detail: image request fails with `ERR_BLOCKED_BY_ORB`.

Fresh follow-up checks, after the user's narrowed authorization:

- Bootstrapped effective filesystem configuration was inspected without a database connection/query or Artisan write command.
- Public-root inventory summarized file counts and sizes; no private attachment contents were opened. No existing files were modified or deleted.
- No conflicting link/directory, no root reparse point, zero nested reparse points.
- Support-document storage and authenticated download code confirmed the exposure concern.
- Original Gallery PNG SHA-256 remains **`8dba7d1c803540156c9865e398f4228786df78a04d848752dfee196ab0f6d041`**.
- Existing exact image GET remains **403**, `text/html; charset=utf-8`, **6,659 bytes**, PNG-signature check **false**. The safety stop occurred before any link creation or post-repair browser acceptance.

No automated regression suite, build, migration, MySQL test or concurrency subtree was executed for this investigation. Historical requested baselines (dashboard 1,600, Donations 163, Payments 208, public 99) are not represented as fresh passes. No product implementation has been modified to warrant reporting a repair regression result yet.

## I. Real browser verification

**Pre-fix reproduction only, not acceptance.** Headless installed Chrome was driven through existing Playwright. No Laravel response was mocked. No browser security flag was disabled. No screenshot or successful PNG decode is claimed. Authenticated dashboard acceptance awaits a safe authorized session and storage repair. The historical upload response was not captured; persisted metadata and current public serialization were inspected instead.

## J. Manual UAT environment

Observed running processes:

- Dashboard: Next dev, `localhost:3016`, launcher PID 24484, server PID 27604.
- Public frontend: Next dev, `localhost:3000`, launcher PID 24480, server PID 28840.
- Laravel: `php artisan serve`, PID 15024; PHP server PID 14852, `127.0.0.1:8000`, router `DwamCMS/server.php`.

Source environment and bootstrapped read-only configuration identify **MySQL `cms_dashboard`**, `APP_ENV=local`, and `DwamCMS/storage/app/public`. Read-only SELECTs in this database find the exact manually created project and upload. There is no cached Laravel configuration file. These observations do not prove this populated database or public disk is isolated/exclusively disposable.

The older `docs/manual-uat-00/runtime-pointer.json` points to `.manual-uat-local-c88a8606-c8aa-46b0-9c50-034b1ac69e4b`, a separate SQLite runtime. It is not the observed active application path. It was not recreated, disposed, or substituted for the current human session. The earlier integration report explicitly warns against assuming `cms_dashboard` is disposable. `MANUAL_UAT_00_READINESS.md` was not found by filename search.

No records, administrator, token, uploaded bytes, attachment, storage link, environment configuration or service process were deliberately changed. Only normal read HTTP/browser requests and targeted read-only database SELECTs were used; application request middleware may perform its normal visit/session bookkeeping. No credentials or private application keys were printed.

## K. Remaining limitations

The follow-up instruction explicitly removed database disposability as a prerequisite for this filesystem-only operation, while prohibiting database changes and requiring that the public target contain no private material that would be newly exposed. The latter condition failed: the exact concern is **identity-document and application attachments co-located on the proposed public disk**. This is the current blocker; no further confirmation of database isolation is requested.

Completing image acceptance now requires a separately scoped safe serving/storage design, such as serving only approved public media directories or separating sensitive attachments from the public disk. Neither was implemented because the current instruction prohibits application/configuration changes, moving/deleting existing files, and directs a stop on unsafe exposure. Do not resolve this by exposing the entire disk or assuming existing uploads are synthetic.

Production must provide public-disk serving through the configured public link or equivalent web-server/object-storage configuration, with the configured approved origin and real image bytes. It must continue to exclude private and receipt files. MySQL integration/concurrency acceptance remains separately unverified.

## L. Verdict

**BLOCKED â€” whole-disk link would expose identity/application attachments.** The requested focused read-only safety check is complete. The link was not created. **Not FIXED:** successful real-browser image decoding in both applications has not been achieved. The existing project, account, attachment, uploaded file, database and running services were preserved. No commit, push, deployment or cleanup occurred.
