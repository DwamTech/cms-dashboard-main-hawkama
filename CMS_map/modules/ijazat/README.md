# Ijazat

Registry key `ijazat`. Activation `dashboard_module:ijazat` and public visibility `dashboard_public:ijazat` default to disabled. Readiness checks the additive `ijazat` table through the generated module registry. Existing projects with no explicit activation and new minimal installs leave the module off. An explicit full profile on a fresh install may enable Dashboard management. Public visibility still needs its own setting. Public clients can read `module_ijazat_enabled` from [site settings](../../core/site.md).

Dashboard routes require `ijazat.manage` and provide draft, publication, search, edit and removal from circulation. A title is required. Drafts can omit content. Publication requires CMS-sanitized written content, a PDF up to 20 MiB, an MP4 up to 200 MiB or a combination of these. The editor keeps the existing request limit. If the selected attachments total over 205 MiB, save one first and add the other on edit. There is no classification field.

Published items expose a paginated list and slug detail through [the public contract](../../contracts/ENDPOINTS.md). Attachments are stored privately and served only while the record and its module are publicly available. PDF responses open inline by default. Append `?download=1` to download. MP4 playback supports byte ranges. In AlBakry navigation, the public link appears under مجالس السماع.

Verify missing media rejection on publish, combined-format display, PDF inline and download, partial MP4 responses, and anonymous denial for a draft.
