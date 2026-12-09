# Scientific reading, listening and navigation

Check the appropriate module key and public scope in [live site state](../core/site.md). Build the following paths from the [route inventory](../contracts/ENDPOINTS.md). Every scope has a separate list, preview or playback contract.

| Area | Entry points and progression |
|---|---|
| Books | GET /api/library/navigation and /api/library/stats for auxiliary controls; GET /api/library/books with search, section_id, series_id, type (single or part), page and per_page (20 default, 1–100 clamped); GET /api/library/books/{id} accepts ID or slug. Read detail through book and render optional parts only when supplied. |
| Scientific library | GET /api/scientific-library/home, /catalog or /filter-options; /items is the paginated collection. Use the item slug for its detail and any exposed /read or /download action. Keep file access within the publication rules. |
| Indexes | GET /api/library-indexes/summary, /golden-visits or /guests. Contributions are distinct POSTs with trusted-IP handling and an approval workflow. GET /api/library-subject-indexes is a separate category surface with distinct PDF routes. |
| Dissertations | GET /api/dissertations/home, /stats and /filter-options for landing and filters. GET /api/dissertations for paginated search; the detail route resolves a supported ID or slug. |
| Listening and video | GET /api/listening/home and /api/listening/series; GET /api/scientific-videos/home, /filter-options or /items. Use the matching series or video detail. Playback availability, poster images and provider links depend on published data. |
| Fatwas | GET /api/scientific-fatwas/home, /options and /items for published content. Read the selected detail path first. POST /api/scientific-fatwas/questions for user questions; validate name, email, title, question, category selection and consent against the surface's request rules. Legacy /api/fatwas is separate. See [trusted IP](../standards/bff.md). |
| Hadith cards | GET /api/hadith-cards/home and /projects. Follow the project's own handles and media links. |

Staff publish each asset through its own CMS surface. Maintain separate loading, empty, invalid, missing and unavailable states. Follow explicit response media fields and use [media rules](../core/media.md). Do not infer catalogue relations or arbitrary sort flags from another route. Private book AI requires separately configured document providers and authorization. Its runtime is outside the synthetic proof. Validate list and detail on an enabled empty installation and on a fixture with at least one published asset before accepting a real website.

## Detail and media behavior

- A dissertation may have no source. Honor has_file and file_url; read the generated PDF URL and handle missing bytes separately from a missing record. POST its view endpoint separately from retrieval.
- A listening series requires at least one published session. Open a session by its slug within the series, use previous_session and next_session for navigation and hide the controls when null. Send a view POST for the intended page. Use supplied audio and book URLs with their download flags.
- The fatwa list and home use listed records. A published unlisted answer can open through its direct slug, while drafts return 404. Load active categories from /options. Public question submission goes to the review inbox and does not create a public answer.
- For the scientific library, choose a reader, an external link or an embed from the type and returned URLs. A denied download returns 403. For scientific videos use the Range-capable stream for uploaded files, the returned watch URL for links and embed_url for supported embeds. An approved direct download can return 302. Resolve only the provided destination.
- Open the Hadith project, prefer its dedicated cover and request gallery pages on demand. An unpublished card is absent. Galleries validate per_page from 1 to 50. Record views at the project level.
- Library guest and golden-visit entries are pending until moderated. Read only approved entries. A golden-visit detail may have text, a portrait, a visitor message image or combinations. The visitor message image is no-store. Subject and alphabetical indexes are independent datasets. Follow pdfUrl and retain its type query parameter. A wrong dataset or missing PDF returns 404.
- BinQasim governance PDFs use /api/documents with governance_type regulations, financial-reports or annual-reports. Use the returned file_url and download_url. This is distinct from library subject index PDFs and generic document download recording.

The [coverage report](../contracts/COVERAGE.md) distinguishes loopback binary or JSON assertions, existing Backend tests and source inspection. The loopback media samples confirm the controller, response headers and bytes or byte ranges. They are synthetic media and have no browser playback assertion.
