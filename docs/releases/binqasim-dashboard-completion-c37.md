# Bin Qasim support dashboard requirements closure

Existing C33/C36 functionality was preserved: real support totals/status/time series from the shared authenticated API; separate individual/institutional request lists, calendar filters, responsive tables and all three PDF modes. General content analytics on the landing page were already present and are unchanged.

The missing card-to-list navigation is completed with independent full-card links. Active date/status/search filters are retained so the destination list matches the card total; pagination is not forwarded. The existing support-statistics request is reused without an additional backend service or query.

The support overview now also visualizes its existing status counts and daily/monthly series. Missing periods between observed dates show zero; undated requests remain included in the total with an explicit note excluding them from the time axis. Empty/single-period states are supported. Native responsive SVG/CSS charts include accessible titles and a tabular alternative; no chart dependency or demo data is introduced. Existing per-list insights and all content analytics remain unchanged. Rendering is still gated by Bin Qasim deployment identity and the support management permission on the dashboard.

Verification uses known synthetic counts: 39 individual/35 institutional requests, including 1/2 undated; a Bahrain day filter selects 23/22. Browser checks compare every status count and dated-series sum against the synthetic database, click both cards, verify distinct destinations/headings, calendar filtering, table containment on desktop/mobile and summary/full/single PDF downloads for both kinds. Source/permissions/filter/PDF focused tests remain required. No production test account or data is created.

Only Admin changes. Deploy its tested Main build only to Bin Qasim, preserve local environment/files/previous build and restart only Bin Qasim Admin. Do not change Backend, mail/worker, databases, Tourist Mecca or shared services. Production authenticated owner UAT remains distinct from local synthetic browser acceptance.
