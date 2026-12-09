# Supervisors: modules, not permission keys

An administrator gives a supervisor **modules**. Behind each module the dashboard sets the
permissions its pages need; the permission keys are never shown.

- **Base pages** (home, «حسابي») belong to every account. `dashboard.view` is always saved with the
  account; it is not a choice.
- **Only switched-on modules are offered.** A module is available while any of its developer switches
  is on (`supervisor-modules.ts`, `switches`). Core modules (support requests, reports, settings) have
  no switch. Administrator-only items (supervisors, feedback, applications, SEO) are never offered.
- **Server rule (every deployment):** the BFF rejects a *new* grant for a switched-off module
  (`module-grant-guard.core.ts`, `verifyModuleGrants`). Grants stored before a module was switched off
  are kept and do nothing; the form and the detail page say so.
- **Sidebar preview:** the form shows what the account will see, computed by the real navigation
  (`getDashboardNavigation`), so the preview cannot drift from what the sidebar renders.
- **Landing:** an account without the home permission is sent to its first available module
  (`firstAccessibleDashboardRoute`) instead of a dead «no access» page.
- **Roles** stay (admin / editor / author / reviewer): the role still matters inside some pages
  (for example only authors write articles).
- **Passwords:** minimum 8 characters, confirmation must match; the backend hashes on save, and a
  password change never touches modules or other fields (`SupervisorPasswordFlowTest` in the backend).
