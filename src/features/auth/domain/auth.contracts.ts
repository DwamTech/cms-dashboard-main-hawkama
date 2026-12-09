import { donationsAdditionalPermissions } from "./donations-permissions";

export type AdminRole =
  "admin" | "editor" | "author" | "reviewer" | "super_admin";

export const dashboardPermissions = [
  "donations.projects.view",
  ...donationsAdditionalPermissions,
  "dashboard.view",
  "articles.manage",
  "activities.manage",
  "books.manage",
  "dissertations.manage",
  "listening.manage",
  "hadith_cards.manage",
  "visuals.manage",
  "gallery.manage",
  "sections.manage",
  "supervisors.manage",
  "reports.view",
  "seo.manage",
  "settings.manage",
  "support_requests.manage",
  "pages.view",
  "pages.create",
  "pages.update",
  "pages.publish",
  "pages.preview",
  "pages.archive",
  "pages.restore",
  "pages.delete",
  "fatwas.view",
  "fatwas.view_details",
  "fatwas.view_private",
  "fatwas.manage",
  "hadith_discussions.manage",
  "ijazat.manage",
  "fatwas.answer",
  "fatwas.update_answer",
  "fatwas.archive",
  "fatwas.restore",
  "library_indexes.manage",
  "library_subject_indexes.manage",
  "comments.manage",
  "tour_guides.manage",
  "tourism.bookings.view",
  "tourism.bookings.manage",
  "tourism.guides.manage",
  "tourism.commissions.manage",
  "tourism.packages.view",
  "tourism.packages.create",
  "tourism.packages.update",
  "tourism.packages.delete",
  "tourism.past_trips.manage",
  "tourism.audit_logs.view",
] as const;
export type DashboardPermission = (typeof dashboardPermissions)[number];

export type AdminSummary = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  /** Developer account (CLI-managed). Its `role` is reported as "admin". */
  isDeveloper?: boolean;
  isActive: true;
  dashboardPermissions: readonly DashboardPermission[];
};

export type LoginCredentials = {
  identity: string;
  password: string;
};

export type AdminSessionResult = {
  admin: AdminSummary;
  /** Laravel Sanctum personal-access token. Server-only; never serialize it. */
  token: string;
};
