# Presentation, localization and SEO

Use locale-aware text and date formatting. Set lang and dir on the document and use CSS logical properties for RTL. Label form controls, announce asynchronous errors, preserve keyboard focus and supply appropriate alt text. Test both scripts at mobile and desktop viewport widths.

The Frontend decides canonical URLs. Use a published route and approved SEO projection, avoid indexing private/preview pages, and render real 404 pages for absent content. For URLs and canonical aliases, use the Backend resolver's supported response. Never expose draft URLs in a navigation menu or sitemap.

Branding updates become visible without rebuilding when the Frontend obtains identity, contact and availability dynamically and honors their cache policy. Build-time branding and static export need a refresh mechanism chosen by the Frontend.

## Inline editorial images

Public rich content can include images from the CMS-owned `/storage/editor-images/` prefix. Keep their alternative text and aspect ratio. The Backend accepts this location and safe image attributes when it cleans the HTML, then projects the same markup on supported read endpoints. An image upload does not publish a draft; the returned image URL is a public editorial asset. Private application attachments and protected files keep their separate authorization rules.

The Dashboard sends a multipart `image` through its authenticated, same-origin editor route. The Backend checks the corresponding content module and authoring permission, accepts JPEG, PNG and WebP up to 5 MiB and 4000 pixels per side, and returns the normalized WebP URL and dimensions. The authenticated paths are `/api/admin/articles/editor-images`, `/api/admin/activity-articles/editor-images`, `/api/admin/pages/editor-images`, `/api/admin/scientific-library/editor-images` and `/api/admin/hadith-discussions/editor-images`.
