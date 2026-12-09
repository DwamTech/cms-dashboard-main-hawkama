# News, testimonials and activities

Before showing any of the three streams, confirm `modules.articles` from `GET /api/dashboard-modules` and `module_articles_enabled` from `GET /api/support/settings`. This latter field exposes the shared editorial public visibility switch. Activities and testimonials additionally require `modules.activities` or `modules.testimonials`, respectively. Treat an unavailable discovery response as an error and handle the live content response separately. Staff publish an article with the correct content type. A draft, an article with a future publication date or an article behind an inactive section is outside the public site-articles query.

| Surface | Home | Collection | Detail |
|---|---|---|---|
| News | GET /api/site-articles/home | GET /api/site-articles/items | GET /api/site-articles/items/{slug} |
| Testimonials | GET /api/site-articles/testimonials/home | GET /api/site-articles/testimonials/items | GET /api/site-articles/testimonials/items/{slug} |
| Activities | Use the collection | GET /api/site-articles/activities/items | GET /api/site-articles/activities/items/{slug} |

Collection query accepts search and category as nullable strings up to 255 characters, page at least 1 and per_page between 1 and 24 (default 6). Category names are available in filter_options.categories. Flags pinned_first and random accept Laravel boolean input. Pinning applies to news and takes precedence over random ordering. Default order is published_at and id descending. Preserve pagination query values and render empty data with pagination metadata as a successful empty result.

Home returns up to six cards with site-level article and category counts in stats. Detail returns the full data and related_articles. Use the slug from a card, display the bounded sanitized content as rich text, and use the supplied media metadata. Optional featured_image_url and nullable author_name need layout fallbacks. Use the same item path with /view appended and POST if the design requires a view count. The response contains data.counted and data.views_count. A missing detail slug yields 404. A disabled site-articles module returns 403 with a no-store response. An unparseable filter yields 422. See [presentation safety](../standards/presentation.md).

Acceptance includes a filtered list, a second page, an invalid page size, a valid slug, a missing slug, an inactive module and a separate testcase for the site's other enabled editorial types. Sources are PublicSiteArticleController, ListSiteArticlesRequest, SiteArticleCardResource and SiteArticleResource.
