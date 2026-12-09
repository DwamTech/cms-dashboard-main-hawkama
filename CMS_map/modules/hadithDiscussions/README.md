# Hadith discussions

Registry key `hadithDiscussions`. Activation `dashboard_module:hadithDiscussions` and public visibility `dashboard_public:hadith_discussions` default to disabled. Readiness checks the additive `hadith_discussions` table. Existing projects with no explicit activation and new minimal installs leave the module off. An explicit full profile on a fresh install may enable Dashboard management. Public visibility still needs its own setting. Public clients can read `module_hadith_discussions_enabled` from [site settings](../../core/site.md).

The Dashboard requires `hadith_discussions.manage`. Title, scientific classification and rich text are managed with independent PDF and DOCX attachments. Use the existing classification suggestions or add a new label. The public dataset supports classification and title filters. There is no public intake.

Only published records and their private attachments are accessible anonymously. Use [the contract](../../contracts/ENDPOINTS.md) for pagination, slug details and downloads. In AlBakry navigation the link follows الفتاوى الحديثية.

Verify publication and activation independently. A grant to manage fatwas does not grant access to discussions.
