# Public and private media

Use API-provided public URLs and alt metadata. Do not invent /storage URLs from a database ID or file name. The publication-media route is a guarded projection. Show a fallback when a required public asset is absent, revoked or the browser fails to decode it. Distinguish an image, a direct video stream, a download and an embed.

Use authenticated or capability-bound endpoints for private attachments and receipts. Never put their URLs in a shared cache, search index or public site map. Avoid exposing raw support upload paths. Historical and deployment-specific records can have distinct storage rules. A successful request or MIME header alone does not prove that the expected asset rendered.

When auditing media, check that the item is published, the response contains the intended URL, and the browser can use the exact asset with appropriate content type and access controls.

## Published asset and preview links

A publication media link may include the stored filename. Request the complete CMS-supplied URL. The optional filename is checked against the asset basename; serving also checks deployment, module activation and a live published reference. Apply private no-store, nosniff and sandbox. File clients should support 206 range responses where applicable and handle 404 when content is unpublished or moved. Existing older public-storage URLs have their historical behavior.

Pages preview is revision-bound and expires or can be revoked. Keep the capability in the authorized preview flow, filter tokens from logs and browser analytics and disable caching and indexing. Preview is distinct from ordinary published page resolution.
