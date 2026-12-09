# Identity, contact and live site state

| Read | Contract |
|---|---|
| GET /api/site-identity | data contains name and description with ar/en, logo_url, logo_dark_url, favicon_url, colors.primary/secondary and source. With no saved identity source is fallback, the display values are null and the Frontend chooses its local branding. Use ETag and If-None-Match with public max-age=300 and handle 304 without JSON. |
| GET /api/site-contact | Top-level social, telegram_channels, phones and business_details. telegram_channels has url and nullable label. /social, /phones and /business return their respective projection directly. |
| GET /api/dashboard-modules | modules boolean map, unavailable reason map, runtime_managed boolean. Use names from the generated registry. |
| GET /api/support/availability | data.individuals_enabled and data.institutions_enabled reflect effective intake. Cache-Control no-store. |
| GET /api/site/status | status is open or closed. The Frontend implements the maintenance UI. |
| GET /api/support/settings | Legacy settings plus public module visibility projections in runtime activation mode. Select only the flags the project needs. |
| GET /api/system-content/{key} | Keys about_waqf and masaref_alre3. An existing allowed key yields id, key, content, created_at and updated_at. A missing or disallowed key yields key, empty content and exists false with 200. |
| GET /api/site/news-ticker | Use the server's public ticker items. Check empty results before showing the ticker. |
| GET /api/site/statistics, /api/site-statistics | Distinct statistics projections. Read the schema and specific endpoint before choosing a renderer. Dashboard facilityStats is a sidebar setting. |

Run the identity fixture with CMS-managed names and three assets, then with fallback. Hide navigation whose content scope is inactive. The module registry describes possible modules. It never replaces the live availability response. See [branding and footer](../website-integrations/branding-and-footer.md).
