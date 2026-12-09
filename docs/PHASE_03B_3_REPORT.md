# Phase 03B-3 — Donations Project Media Management

Date: 2026-10-24 (Africa/Cairo). Scope: `cms-dashboard` only. Verdict: **COMPLETE for implemented local/synthetic acceptance**. Live Laravel/storage acceptance remains unverified.

## A. Initial baseline

Preserved the existing uncommitted Phase 03A, 03A-F1, 03B-1 and 03B-2 implementation. The saved 03B-2 full test result contains **1,307 passing tests in 201 files**. Final comparison retains every original test name and adds 110 media tests. No reset, branch switch, commit or deployment occurred.

Read repository `AGENTS.md`/`CLAUDE.md`, all four preceding dashboard phase reports, installed Next.js 16 Route Handler guidance, current project/auth/authorization/session/BFF/dialog implementations and existing Gallery repository, schemas, service, upload and preview components. Read backend routes, media requests/controller/service/resources/models, Gallery controller/upload request/model, project media and Gallery tests, and public frontend instructions/media rendering contracts. Backend and public frontend inspection was read-only. No Laravel process, database operation, upload, migration, seeder, queue or provider call was executed.

## B. Actual backend media contract

Source authority: `DwamCMS/routes/api.php:107`, `DonationProjectMediaController`, `StoreDonationProjectMediaRequest`, `ReorderDonationProjectMediaRequest`, `DonationProjectMediaService`, `DonationProjectMediaResource`, `DonationProjectResource`, and the project/media models. All routes below require Sanctum, active dashboard actor and **`donations.projects.manage`**.

| Path after `/api/admin/donation-projects/{project}` | Method | Input / actual success |
| --- | --- | --- |
| `/media` | POST | Existing positive integer `gallery_media_id`; `role=cover\|gallery\|video`; optional nullable caption max255; **201** `{data: MediaResource}` |
| `/media/reorder` | PUT | Nonempty `items`; distinct integer ids; distinct nonnegative integer sort orders; **200** `{data: [MediaResource...]}` |
| `/media/{media}/cover` | PUT | No authored sort order; **200** `{data: MediaResource}` |
| `/media/{media}` | DELETE | No authored body; **204**, empty body |

Resource fields are `id`, `uuid`, `type`, `url`, `mime_type`, `caption`, `sort_order`. URL generation uses `Storage::disk($disk ?: 'public')->url($path)`; raw disk/path is absent. Project reads separately require view and load all media. The relationship orders by `sort_order`, then id; the resource takes the **first image as cover**, other images as gallery, and videos separately. Cover mapping does not require the first image's current sort order to already equal zero.

Attachment creates an association referring to the existing Gallery file path. Images permit JPEG/PNG/GIF/WebP/AVIF; videos permit MP4/M4V/QuickTime/WebM/Ogg MIME values. Service checks actual asset type, exact approved MIME, public-disk file existence and actor ownership **or backend `gallery.manage`**. It prevents duplicate asset/type attachment by checksum. These authoritative checks remain in Laravel; frontend validation does not certify file contents, physical existence or ownership.

Cover requires an image belonging to the project; it increments other image sort orders and sets the selected image to zero. Reorder accepts a **subset** of current project images in Laravel, with no complete-list or cover-preservation rule. Videos and foreign-project images are rejected. The dashboard deliberately submits a complete image order preserving its current cover rather than exposing unsafe subset/cover changes through reorder. Detach removes the project-media model; it does not delete the original GalleryMedia record or file.

Errors: 401/403 auth/permission; missing route-bound project/media404; unknown attachment asset id422 from `exists` (or404 if it disappears afterward); duplicate/type/MIME/missing-file/ownership422; wrong-parent cover404 through scoped relationship lookup; wrong-parent detach422; invalid/foreign reorder422; possible upstream/network/timeout failures. A 409 is handled defensively, not asserted as a specific backend contract. Media services impose **no project lifecycle-state restriction** and no cover-based publication prerequisite. No caption update endpoint exists.

## C. Gallery integration

Reuses the existing authenticated **`GalleryMediaRepository.list`**, `GET /api/admin/gallery-media`, with `page` and `per_page=100`. Laravel returns a raw paginator, not a Donations resource envelope. Existing item fields include id/type/name/MIME/size, raw path, uploader and appended URL (`asset('storage/'.$path)`). Only id/type/original_name/MIME and sanitized URL reach selector props; path/uploader/raw metadata are discarded.

The new loader validates `last_page`, current page, requested page size, total and page lengths, and reads every page. It rejects duplicate ids, inconsistent totals, incomplete pages and missing metadata rather than showing a partial catalog. Its 1,000-page defensive bound fails visibly. A 104-item browser fixture selects image **101 from page two** and video102. Unit coverage independently verifies full pagination and failure modes.

Gallery upload permits additional formats such as BMP/HEIC/HEIF and some video types that Donations attachment does not permit. Selection is filtered using the narrower verified Donations allowlists. No raw asset-id input or external URL input is offered. The BFF reloads the authorized complete catalog and validates the supplied id/type/MIME before attaching, so a forged browser id alone cannot authorize attachment.

Gallery upload remains the existing `/dashboard/gallery-media/new` workflow, using its existing Gallery authority and upload form. The media page links to it when selection is permitted; no new uploader, storage engine, file forwarding or gallery deletion is implemented. Selection also honors the existing Gallery module feature flag. No Gallery implementation or permission preset was changed.

## D. Project media UI

Added `/dashboard/donations/projects/[id]/media`, linked from project detail, with an Arabic breadcrumb and the existing protected layout. The server calls the existing view guard before project/Gallery reads. Viewers get the actual cover, gallery, videos, title/reference, existing captions and empty states. Managers receive context-appropriate actions. Counts derive only from complete project resource arrays.

Cards and responsive grids use shared components/tokens and local CSS. The cover is explicitly badged. Long Arabic captions wrap. Safe image thumbnails link to their public full-size URL; image-load failure produces a visible fallback. Videos are safe public links, without autoplay, transcoding or thumbnail generation. Captions are entered only during attachment and remain read-only afterward.

Media URL trust retains the configured backend origin. Only HTTP(S), credential-free, approved-type/MIME URLs are previewed; unsafe protocols, protocol-relative URLs, SVG/HTML paths, query-bearing/signed URLs and fragments are omitted. No arbitrary external host, CDN wildcard, image proxy or Sanctum forwarding was added. Initial props are sanitized server-side, and refreshed browser data is checked again before rendering links. Existing project-detail previews now reuse this same stricter check.

## E. Media attachment

The form offers cover/gallery/video role, matching authorized assets and optional caption. Strict DTOs reject extra fields, unsafe/nonpositive ids, unsupported roles and captions beyond 255 Unicode characters. Required choices, inline asset/caption errors, error-summary focus, pending state and a synchronous in-flight lock prevent rapid duplicate submission. Recoverable errors retain entered values. Laravel validation messages remain available with Arabic guidance.

The existing server API client requires exact upstream **201**, validates the resource and checks returned type/MIME and cover sort zero where applicable. Browser transport independently validates 201 and envelope. Only confirmation produces success, followed by an authenticated project refetch and server refresh. No optimistic attachment or automatic mutation retry occurs. Missing physical file, ownership denial, duplicate attachment and unavailable/invalid acknowledgement remain failures; the UI never bypasses them.

## F. Cover and reordering

**تعيين كصورة رئيسية** uses only the verified PUT cover endpoint with an empty object. Before writing, the BFF performs an authorized uncached project read and verifies that the selected attachment is a current image of that project. A confirmed resource must identify that image with sort order zero. The UI refetches actual media afterward rather than reconstructing Laravel's increments locally.

Accessible up/down buttons stage **gallery-only** order changes. A visible message labels the proposal as unsaved. The current cover is fixed and videos have no reorder controls. Save sends every current image attachment once, current cover at zero and gallery positions contiguous afterward. BFF validates exact current membership, uniqueness, coverage and cover preservation before PUT; stale/partial/video/foreign orders fail before mutation. The returned collection must match ids and requested sort orders before success. Backend rejection leaves no saved-success claim; a successful read after 404/409/422 refreshes stale context.

Laravel can implicitly promote the first remaining image after cover detachment, including one whose sort order is positive. The dashboard accepts the resource mapping and uses a subsequent explicit cover/reorder operation to establish zero when appropriate; it does not invent an extra mutation during detach.

## G. Detachment

**إزالة من المشروع** opens the shared confirmation dialog with the selected caption or safe attachment label. Its text explicitly says the original Gallery file remains. Open/cancel sends no DELETE. Confirmation is synchronously locked; pending controls cannot dismiss or repeat the request.

The BFF verifies current project membership before the fixed project-specific DELETE. It requires exact **204** and returns an empty browser-facing204. Neither layer parses that success body as JSON. Only acknowledgement followed by actual project refresh updates the displayed attachment collection. On failure the prior record remains; 404/409/422 attempt a safe read refresh and no mutation retry. If acknowledgement succeeds but refresh fails, the UI distinguishes the confirmed operation from the unavailable refreshed display.

No request targets shared Gallery DELETE, deletes a shared file, reassigns a project, cascades removal or changes financial counters.

## H. Permissions and security

| Actor | Media page | Cover/reorder/detach | Asset selection/attachment |
| --- | --- | --- | --- |
| Project view only | Read-only | Denied | Denied |
| Project manage only | Denied: no view | Denied by dashboard context checks | Denied |
| Project view + manage | Allowed | Allowed | Requires Gallery authority separately |
| Project view + manage + Gallery manage | Allowed | Allowed | Allowed if Gallery enabled, catalog complete, and Laravel accepts asset |
| Gallery-only / no grants | Denied | Denied | Denied |
| Ordinary active admin | Existing ordinary backend permission policy | Allowed | Allowed subject to same validation and backend checks |

**Dashboard context policy:** media mutation BFFs require view **and** manage because every operation preflights the current project media context. This is stricter than Laravel's manage-only write middleware and does not grant view implicitly. Attachment additionally requires `gallery.manage` and enabled Gallery functionality. Managers without Gallery can still change/remove/reorder their existing project attachments. The frontend does not implement a substitute ownership rule or assume admin skips service validation.

BFF mutations enforce existing same-origin, current server session/actor, exact permissions, canonical safe ids and strict DTOs before protected operations. All targets are fixed project-media paths; no generic proxy, file-stream forwarding, new auth scheme, browser token, credential URL or auth logging is introduced. Sensitive reads/writes use no-store. Session expiry/forbidden results use existing login/no-access handling. Existing twelve Donations permission strings, role presets and financial authority are unchanged.

## I. Files changed

Added under `src/features/donations/project-media/`:

- `media.contracts.ts` — attachment/snapshot/write contracts, approved MIME, trusted URLs and cover-preserving complete order validation.
- `media.repository.ts` — fixed project-media operations and complete Gallery repository reuse with metadata minimization.
- `media-bff.ts` — current actor/origin/permission/context/catalog validation and exact acknowledgements.
- `media.server.ts` — guarded SSR loading, sanitized props, existing module flags and runtime wiring.
- `media.client.ts` — fixed browser operations, exact201/200/204, no retry.
- `media-ui.tsx`, `media.module.css` — responsive Arabic cards, selection, previews/fallback, staged ordering and confirmed detach.
- `media.test.tsx`, `media.server.test.tsx` — **110** new focused tests.

Added routes:

- `src/app/(protected)/dashboard/donations/projects/[id]/media/page.tsx`
- `src/app/api/donations/projects/[id]/media/route.ts`
- `src/app/api/donations/projects/[id]/media/reorder/route.ts`
- `src/app/api/donations/projects/[id]/media/[mediaId]/cover/route.ts`
- `src/app/api/donations/projects/[id]/media/[mediaId]/route.ts`

Modified:

- `src/features/donations/projects/projects-detail.tsx` — media-page link.
- `src/features/donations/projects/projects.contracts.ts` — preserve verified media uuid in actual project responses.
- `src/features/donations/projects/projects.server.ts` — share stricter URL/MIME trust with detail previews.
- `src/features/donations/projects/projects.server.test.tsx` — existing trusted-URL fixture includes its actual image MIME; original test name/assertion retained.
- `src/features/donations/donations.test.tsx` — exclude this precisely authorized media subtree from the old read-only source scan; new media route/DTO tests independently enforce its allowed operations.
- `src/shared/components/layout/dashboard-breadcrumbs.ts` — media breadcrumb; formatting of existing special cases.

Evidence additions: this report; `docs/phase-03b3/browser-review.mjs`, `browser-results.json`, `test-results.json`, and the 42 screenshots listed in the media browser manifest. The unchanged 03B-2 browser harness was also rerun; its existing `docs/phase-03b2/browser-results.json` and 51 named screenshot outputs were regenerated against this build for project regression evidence. Its harness and historical report text were not edited.

No Gallery business implementation, dependency manifest/lockfile, shared UI primitive, backend/public frontend, Payments module, schema, actual environment file, security-header policy or production configuration changed.

## J. Tests

| Executed gate | Actual result |
| --- | --- |
| Focused media suites | **110 passed**, 2 files: 99 contract/BFF/client/view and 11 server/page tests |
| Donations + Gallery + auth + authorization + layout regression | **625 passed, 32 files** |
| Full `npm test` with JSON reporter | **1,417 passed, 0 failed, 203 files** |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS, 0 errors; same 3 inherited warnings |
| `npm run build` | PASS, including new protected/BFF routes |
| `git diff --check` | PASS |
| Media Chrome browser harness | PASS, synthetic desktop/mobile |
| Existing project Chrome browser harness | PASS, including missing-currency fail-closed run |

All **1,307 baseline names remain present and passing**; no skips/removals/renames hide a regression. Comparison is [test-results.json](phase-03b3/test-results.json). New tests cover strict ids/roles/captions/extra-field rejection; actual envelopes; MIME narrowing and URL trust; complete/incomplete Gallery pagination; raw metadata removal; view/manage/Gallery independence and module flag; current actor failures; origins; project membership; exact201/200/204; complete cover-preserving image order; no video reorder or shared Gallery delete; backend statuses and no retries; empty/read-only/manager states and guarded data loading.

The full suite caught hardcoded configurable Gallery wording, corrected by using existing dashboard copy. The React refs lint rule prompted extracting attachment-card rendering into a component, keeping in-flight refs in event handling. No rule/assertion was disabled. The three unchanged warnings are gallery-media.mapper/join-applications-bff.core unused variables and tourism-admin-view's existing image warning. Backend tests were inspected, not run against a database.

## K. Browser review

Production Next runs on **3323**, isolated in-memory API on **3322**, using temporary external Playwright and headless local Chrome. Fixture images are deterministic generated PNG bytes, with explicit successful image decoding assertions. No real assets are uploaded or mutated. Videos are synthetic links; playback/codec compatibility is not claimed. The runner stops its own browser and servers.

At **1440×1000** and **390×844**, verified loaded cover/gallery thumbnails, read-only video link, long caption wrapping, empty states, broken-file fallback, page-two image selection, video selection, caption validation, duplicate attachment, forged invalid MIME422, confirmed cover PUT, staged/confirmed gallery order and cover zero, cancelled removal, wrong-parent422, rapid duplicate confirmations yielding one DELETE204, refreshed removal with shared asset retained, missing-file/ownership rejection and network failure without retry. Viewer, no-Gallery manager, manage-only/Gallery-only/no-grant denials and incomplete catalog failure were exercised without unauthorized protected requests. Existing editor and publication remained functional.

No document overflow or browser page errors occurred. Desktop browser viewports do not certify physical devices. Representative screenshots were visually reviewed:

- [Desktop manager media](phase-03b3/1440-manager-current.png)
- [Mobile viewer cover](phase-03b3/390-viewer-existing.png)
- [Mobile video link](phase-03b3/390-viewer-video.png)
- [Broken preview fallback](phase-03b3/390-broken-preview.png)
- [Page-two image attached](phase-03b3/1440-image-attached.png)
- [Duplicate refusal](phase-03b3/390-duplicate-422.png)
- [Confirmed cover](phase-03b3/1440-cover-confirmed.png)
- [Proposed order](phase-03b3/390-order-draft.png)
- [Confirmed order](phase-03b3/1440-order-confirmed.png)
- [Removal confirmation](phase-03b3/390-detach-confirmation.png)
- [Wrong-parent error](phase-03b3/390-wrong-parent-422.png)
- [Confirmed detach](phase-03b3/390-detached-204.png)
- [No Gallery permission](phase-03b3/390-no-gallery-permission.png)
- [Incomplete catalog](phase-03b3/390-incomplete-gallery.png)

All **42 filenames**, observations and sanitized fixture request bodies are in [browser-results.json](phase-03b3/browser-results.json). Shared-shell internal scrolling means screenshots capture its visible pane. The old project regression harness additionally passed both widths, all five lifecycle actions, exact targets, inactive category preservation and its separate unconfigured-currency run.

**CSP build prerequisite:** the existing Next configuration generates media CSP from `BACKEND_API_URL` at build time. Runtime-only fixture configuration cannot authorize image rendering. Build QA with process-local `BACKEND_API_URL=http://127.0.0.1:3322/api`, then run `node docs/phase-03b3/browser-review.mjs` with `PLAYWRIGHT_MODULE` pointing at the installed Playwright package. Optional `CHROME_PATH` overrides Windows Chrome. Ports3322/3323 must be free. The runner asserts the matching CSP and loaded image dimensions. No production security policy was relaxed; the build used only a temporary synthetic-origin environment override, restored afterward.

## L. Compatibility

Public frontend source is unchanged. Its `cover_image`, `gallery_images` and separate `videos` resources, id/uuid/caption fields and backend order are preserved. That frontend already preserves API image order and handles its own public URL/video MIME rules. The dashboard supplies only Gallery references, never arbitrary external URLs, and leaves published media serialization to Laravel. Project attach/detach does not delete the shared original file.

This dashboard intentionally has narrower preview origin trust than the public frontend's general HTTP(S) URL helper. MP4/WebM/Ogg can be playable in the public frontend; other backend-approved video MIME types may be links rather than playable there. No encoding or frontend compatibility patch was introduced.

## M. Remaining gaps

**NOT VERIFIED:** live Laravel authenticated HTTP mutations, real public disk/file contents, actual MIME sniffing, real ownership combinations, object-storage/CDN configuration, database concurrency, physical devices, exhaustive accessibility and production deployment. Synthetic results establish local behavior only.

Backend checks remain authoritative. Preflight and write are separate reads/transactions and cannot provide atomic stale-version protection; Laravel races/locking behavior need isolated staging checks. A request can mutate before its acknowledgement is lost or invalid. No automatic retry occurs; confirm actual media state before retrying an ambiguous operation. Refresh failure after acknowledgement is explicitly reported.

No approved external CDN host was found. Only the configured backend origin is previewed; signed/query-bearing and external URLs are omitted. Existing CSP must be built for the approved backend media origin, aligned with runtime configuration. No production proxy/CSP change was made. The Gallery loader's visible bound/failure behavior should be assessed for exceptionally large catalogs. Existing project financial-response precision and verified-currency prerequisites remain unchanged; no financial workaround was added.

## N. Phase 03C readiness

Read-only verified contracts, not implemented or called in this phase:

| Admin API | Permission / actual contract |
| --- | --- |
| GET `/api/admin/donors` | `donations.donors.view`; resource paginator, descending id; `privacy_state`, name `search`, page and clamped per_page1–100 |
| GET `/api/admin/donors/{donor}` | Same view permission; resource with id/uuid/name/email/phone/locale/privacy state, verification dates and loaded consent preferences |
| GET `/api/admin/donors/{donor}/contributions` | `donations.donations.view`; donor-scoped resource paginator, created_at/id descending; page/per_page |
| GET `/api/admin/donors/{donor}/contributions/{donation}` | Same donation view permission; resource; explicit cross-donor404 |

Donation history exposes reference, exact amount_minor/currency, status, reservation_state, created_at, public anonymity, project reference/title and is_general. It **does not expose donation id/uuid or receipt information**. The inspected donation model uses default id binding; a list-to-detail destination must not invent an id from a reference. Resolve that additive contract before implementing navigable record details. Donor PII and consent need their exact read permission; manage grants do not imply read. There is no global Admin donation-list endpoint in these registrations, no donor CRUD route despite typed backend metadata, and no financial-statistics substitute.

There is **no Admin receipt list/detail/download/reissue contract** in these Donations routes. Existing `/api/donation-receipts/{receiptUuid}/download` is donor-owned authenticated access or scoped guest capability access, not an admin bypass. The inspected controller enforces matching donor/user or guest browser capability; the service checks ready/issued receipt state, eligibility, configured private disk, file existence and document hash and writes its download audit. It returns private no-store PDF or unavailable401/404/503 as applicable. Recovery request/exchange are public receipt flows with their own throttling/origin/capability rules. Do not reuse those flows as administrator receipt authority or expose raw receipt capabilities. Phase03C receipt administration requires an explicit approved Admin backend contract.

## O. Final verdict

**COMPLETE for local/synthetic acceptance.** Project cover/gallery/video attachment, explicit cover changes, accessible cover-preserving image ordering and confirmed association-only removal are integrated with independent project/Gallery authority and existing secure infrastructure. All 1,307 baseline tests plus 110 new tests pass, along with build/typecheck/lint and desktop/mobile QA. Backend/public/financial logic, actual environments and storage remain unchanged. No real record/file mutation, commit or deployment occurred.
