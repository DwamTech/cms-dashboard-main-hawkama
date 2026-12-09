# Dashboard route coverage

Every protected page lives under `src/app/(protected)` and is mounted by **one** layout
(`(protected)/layout.tsx` → `ProtectedAdminShell` → `AdminShell`). The shell is the same for
every site and every route:

- modern sidebar with grouping, active state and the live review counts on request destinations;
- modern header: configured organization name + logo (`themeConfig.brand`), breadcrumbs, account menu;
- activity rail wherever the signed-in user can see request destinations (support / feedback);
- shared surface tokens, spacing and responsive/mobile navigation.

What may differ per site is **data only**: branding values, enabled modules (developer switches),
authorized users/permissions, and genuinely project-specific business pages. The project name
(`BINQASIM_SUPPORT_DEPLOYMENT`) and the route (`/dashboard` vs other pages) never decide whether
the shell renders its modern parts. `dashboard-shell-consistency.test.tsx` enforces this.

## Page families

All families below render inside the shared shell. "Gate" lists the module / permission /
profile gating that legitimately remains (it decides *whether the page is available*, not how the
shell looks).

| Family | Gate |
| --- | --- |
| `account` | signed-in user |
| `activity-articles` | module activities + activities.manage |
| `activity-sections` | module activities + activities.manage |
| `applications` | module applications |
| `articles` | module articles + articles.manage |
| `books` | books.manage |
| `comments` | module comments |
| `dissertations` | module dissertations + dissertations.manage |
| `donations` | donations module (404 when off) |
| `facility-stats` | settings.manage (sidebar link has its own visibility switch) |
| `feedback` | module feedback |
| `gallery-media` | module galleryMedia + gallery.manage |
| `governance` | module governance + books.manage |
| `governance-documents` | Bin Qasim governance documents (project business) |
| `hadith-cards` | module hadithCards + hadith_cards.manage |
| `hadith-discussions` | module hadithDiscussions + hadith_discussions.manage |
| `ijazat` | module ijazat + ijazat.manage |
| `library` | module library + books.manage |
| `library-alpha-indexes` | module libraryAlphaIndexes |
| `library-indexes` | module libraryIndexes |
| `library-subject-indexes` | module librarySubjectIndexes |
| `listening` | module listening + listening.manage |
| `no-access` | none (landing page for blocked modules) |
| `pages` | module pages + pages.view |
| `programs` | module programs + books.manage |
| `publications` | TouristMecca profile + module library |
| `reports` | reports.view |
| `scientific-fatwas` | module scientificFatwas |
| `scientific-videos` | module scientificVideos + visuals.manage |
| `sections` | module sections + sections.manage |
| `settings` | settings.manage |
| `supervisors` | admin / developer |
| `support-requests` | support_requests.manage; list capabilities follow the backend (see exceptions) |
| `testimonials` | module articles + testimonials switch |
| `tour-guides` | module tourGuides |
| `tourism` | module tourism |
| `visuals` | module legacyVisuals + visuals.manage |
| `volunteer-resources` | TouristMecca profile |
| `website` | TouristMecca profile |

Plus the dashboard home (`/dashboard`), which also uses the shared shell.

## Justified exceptions

Not part of the shell (different purpose, no sidebar by design):

- `/login` (`(public)/login`): authentication screen with its own `auth-shell`.
- `/ui-03a`: public QA harness for the design system, not a product page.
- `src/app/api/*`: BFF route handlers, no UI.

Business gating that stays because the capability genuinely differs by backend, not by look:

- **Support lists/details** (`support-requests`): date range, per-page size, status counts/insights,
  PDF exports, the «deleted» tab and Saudi currency/time zone depend on the Bin Qasim support-reports
  API and soft-delete contract. The generic backend does not implement them, so those sections are
  hidden (not replaced by a legacy page); the list, status filter, details and actions stay.
- **Dashboard home detailed support report**: same support-reports capability.
- **Supervisor form support-module grants**: Bin Qasim permission model.
- **Donation money symbol**: follows the donation snapshot currency (SAR).
- **TouristMecca-only pages and variants** (`publications`, `volunteer-resources`, `website`,
  tourist article/visual/gallery/join-application components): different business content.
- **Governance variants**: depend on the governance profile.
