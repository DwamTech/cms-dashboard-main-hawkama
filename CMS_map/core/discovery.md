# Search and SEO discovery

| Route | Integration |
|---|---|
| GET /api/search | Grouped suggestions with q (2–200 characters), optional limit (1–10, default 5) and modules (comma-separated). The instance may enable library, listening, dissertations, fatwas, videos, articles, hadith_cards, posters and projects. The response has query, results and total_results. Cache-Control no-store. |
| GET /api/search/results | q 2–160 characters after cleaning. The optional filter is named module. Use articles, library, dissertations, listening, fatwas, videos, hadith_cards, posters or projects. page 1–100 (default 1), per_page 6–24 (default 12). Read data, links and meta, with pre-filter facet counts. |
| GET /api/seo/meta | type plus id or slug. Numeric id takes precedence. Optional locale and market constrain the lookup. Use data.title, description, canonical, robots, og, twitter and schema when appropriate. |
| GET /api/public/seo-pages/{slug}, /api/public/seo/v1/pages/{slug} | Separate published SEO projections. Scope the chosen endpoint to the project's publication rules. |
| GET /sitemap.xml, /robots.txt | XML sitemap and text rules from configured CMS SEO settings. Verify URLs and indexing policy against the actual Frontend hostname. |

Search results omit unpublished or inactive items. Paginated matches expose public_path and a bounded metadata object that varies by type. Validate the relative site path before navigation. A 422 calls for fixing the query or filter. Display an empty successful result distinctly from disabled scopes and failed requests. Keep the entered term when retrying.

Treat a missing SEO record as a cue to use the project's safe metadata defaults. Canonical URLs should identify the public Frontend page. Use an explicit indexing policy for previews, protected views and true missing pages. SEO event tracking requires deployment settings and consent handling. See [presentation](../standards/presentation.md).

## SEO page contract versions

Use /api/public/seo/v1/pages/{slug} for the versioned safe projection. Supply locale and market when the page belongs to a specific profile. Read the contract_version, capability flags and revalidation_tags. V1 has typed 404 and 422 envelopes. JSON-LD and social image capability are intentionally disabled there. The legacy /api/public/seo-pages/{slug} exposes the broader SEO page, FAQ, media, CTA and tracking projection. Treat editor-managed URLs and JSON-LD as content and apply project rules before rendering.

The /api/seo/track endpoint acknowledges both recorded and consent-declined events. Respect consent before sending analytics or marketing events and keep personal or payment details out of metadata. Keep facility statistics (/api/site-statistics) distinct from registry-based counters (/api/site/statistics).
