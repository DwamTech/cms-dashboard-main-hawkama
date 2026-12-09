import { dashboardCopy } from "@/core/config/dashboard-copy";
import type { DashboardModuleFlags } from "@/core/config/dashboard-module-flags";
import type {
  DashboardModuleKey,
  DashboardModuleStates,
} from "@/core/config/dashboard-module-keys";
import { dashboardModuleByPermission } from "@/core/authorization/dashboard-modules";
import type { DashboardPermission } from "@/features/auth/domain/auth.contracts";
import { getDashboardNavigation } from "@/shared/components/layout/dashboard-navigation";

/**
 * What an administrator grants a supervisor: whole modules, not individual
 * permission keys. A module is offered only while its developer switch is on,
 * and granting it sets every permission its pages need. The base pages
 * (home and «حسابي») belong to every account and are not a choice.
 */
export type SupervisorModule = {
  id: string;
  /** Developer switches that make the module available (any one). Empty = always part of the dashboard. */
  switches: readonly DashboardModuleKey[];
  /** Permission that tells the module is granted (and is what the list filter searches for). */
  primary: DashboardPermission;
  /** Everything granting the module sets and revoking it removes. */
  permissions: readonly DashboardPermission[];
  hint: string;
  /** Needs a conscious decision (site-wide effect). */
  sensitive?: boolean;
  /** Separate, explicitly named grants shown under the module once it is chosen. */
  advanced?: ReadonlyArray<{
    permission: DashboardPermission;
    label: string;
    hint: string;
  }>;
  label: (states: DashboardModuleStates) => string;
};

const navLabel = (permission: DashboardPermission) =>
  dashboardModuleByPermission[permission].navigationLabel ??
  dashboardModuleByPermission[permission].label;

const fixed = (text: string) => () => text;
const family = (prefix: string, all: readonly DashboardPermission[]) =>
  all.filter((permission) => permission.startsWith(prefix));

const allPermissions = Object.keys(
  dashboardModuleByPermission,
) as DashboardPermission[];

/** Base access every supervisor has, regardless of the modules chosen. */
export const basePermissions: readonly DashboardPermission[] = [
  "dashboard.view",
];
export const basePages: ReadonlyArray<{ label: string; href: string }> = [
  { label: dashboardCopy.common.dashboard, href: "/dashboard" },
  { label: "حسابي", href: "/dashboard/account" },
];

export const supervisorModules: readonly SupervisorModule[] = [
  {
    id: "articles",
    switches: ["articles"],
    primary: "articles.manage",
    permissions: ["articles.manage"],
    hint: "الأخبار والمقالات وما يتبعها من صفحات.",
    label: fixed(navLabel("articles.manage")),
  },
  {
    id: "activities",
    switches: ["activities"],
    primary: "activities.manage",
    permissions: ["activities.manage"],
    hint: "أقسام الأنشطة والفعاليات ومقالاتها.",
    label: fixed(navLabel("activities.manage")),
  },
  {
    id: "sections",
    switches: ["sections"],
    primary: "sections.manage",
    permissions: ["sections.manage"],
    hint: "أقسام المحتوى.",
    label: fixed(navLabel("sections.manage")),
  },
  {
    id: "pages",
    switches: ["pages"],
    primary: "pages.view",
    permissions: family("pages.", allPermissions),
    hint: "عرض الصفحات الثابتة وإنشاؤها وتعديلها ونشرها.",
    label: fixed(navLabel("pages.view")),
  },
  {
    id: "books",
    switches: ["governance", "library", "programs"],
    primary: "books.manage",
    permissions: ["books.manage"],
    hint: "إدارة الحوكمة والمكتبة والبرامج المفعّلة.",
    label: (states) =>
      [
        states.governance && "الحوكمة",
        states.library && dashboardCopy.modules.library.navigation,
        states.programs && "البرامج والأنشطة",
      ]
        .filter(Boolean)
        .join(" · "),
  },
  {
    id: "dissertations",
    switches: ["dissertations"],
    primary: "dissertations.manage",
    permissions: ["dissertations.manage"],
    hint: "الرسائل والأبحاث العلمية.",
    label: fixed(navLabel("dissertations.manage")),
  },
  {
    id: "fatwas",
    switches: ["scientificFatwas"],
    primary: "fatwas.manage",
    permissions: family("fatwas.", allPermissions),
    hint: "صندوق الأسئلة والإجابات والأرشفة، بما فيها الإجابات الخاصة.",
    label: fixed(navLabel("fatwas.manage")),
  },
  {
    id: "ijazat",
    switches: ["ijazat"],
    primary: "ijazat.manage",
    permissions: ["ijazat.manage"],
    hint: "إدارة الإجازات ونشرها ومرفقاتها.",
    label: fixed(navLabel("ijazat.manage")),
  },
  {
    id: "hadith-discussions",
    switches: ["hadithDiscussions"],
    primary: "hadith_discussions.manage",
    permissions: ["hadith_discussions.manage"],
    hint: "إدارة المذاكرات الحديثية ومرفقاتها ونشرها.",
    label: fixed(navLabel("hadith_discussions.manage")),
  },
  {
    id: "library-indexes",
    switches: ["libraryIndexes"],
    primary: "library_indexes.manage",
    permissions: ["library_indexes.manage"],
    hint: "فهارس المكتبة العامة.",
    label: fixed(navLabel("library_indexes.manage")),
  },
  {
    id: "subject-indexes",
    switches: ["librarySubjectIndexes", "libraryAlphaIndexes"],
    primary: "library_subject_indexes.manage",
    permissions: ["library_subject_indexes.manage"],
    hint: "الفهارس الموضوعية والألف بائية.",
    label: fixed("إدارة الفهارس"),
  },
  {
    id: "comments",
    switches: ["comments"],
    primary: "comments.manage",
    permissions: ["comments.manage"],
    hint: "مراجعة تعليقات الزوار.",
    label: fixed(navLabel("comments.manage")),
  },
  {
    id: "listening",
    switches: ["listening"],
    primary: "listening.manage",
    permissions: ["listening.manage"],
    hint: "المقاطع والسلاسل الصوتية.",
    label: fixed(navLabel("listening.manage")),
  },
  {
    id: "hadith-cards",
    switches: ["hadithCards"],
    primary: "hadith_cards.manage",
    permissions: ["hadith_cards.manage"],
    hint: "بطاقات الأحاديث.",
    label: fixed(navLabel("hadith_cards.manage")),
  },
  {
    id: "visuals",
    switches: ["legacyVisuals", "scientificVideos"],
    primary: "visuals.manage",
    permissions: ["visuals.manage"],
    hint: "المرئيات والفيديوهات العلمية.",
    label: (states) =>
      [
        states.legacyVisuals && navLabel("visuals.manage"),
        states.scientificVideos &&
          dashboardCopy.modules.scientificVideos.navigation,
      ]
        .filter(Boolean)
        .join(" · "),
  },
  {
    id: "gallery",
    switches: ["galleryMedia"],
    primary: "gallery.manage",
    permissions: ["gallery.manage"],
    hint: "معارض الصور ومكتبة الوسائط.",
    label: fixed(navLabel("gallery.manage")),
  },
  {
    id: "tour-guides",
    switches: ["tourGuides"],
    primary: "tour_guides.manage",
    permissions: ["tour_guides.manage"],
    hint: "المرشدون وطلبات الرحلات.",
    label: fixed(navLabel("tour_guides.manage")),
  },
  {
    id: "tourism",
    switches: ["tourism"],
    primary: "tourism.guides.manage",
    permissions: family("tourism.", allPermissions),
    hint: "الباقات والحجوزات والجولات والعمولات.",
    label: fixed(navLabel("tourism.guides.manage")),
  },
  {
    id: "donations",
    switches: ["donations"],
    primary: "donations.projects.view",
    permissions: [
      "donations.projects.view" as DashboardPermission,
      ...family("donations.", allPermissions).filter(
        (permission) =>
          permission !== "donations.reconciliation.decide" &&
          permission !== "donations.reconciliation.execute",
      ),
    ].filter((permission, index, all) => all.indexOf(permission) === index),
    hint: "المشاريع والتصنيفات والمتبرعون وسجلات التبرعات.",
    advanced: [
      {
        permission: "donations.reconciliation.decide",
        label: "قرارات مطابقة التبرعات",
        hint: "منح صريح مستقل.",
      },
      {
        permission: "donations.reconciliation.execute",
        label: "تنفيذ تسوية التبرع",
        hint: "منح صريح مستقل.",
      },
    ],
    label: fixed(navLabel("donations.projects.view")),
  },
  {
    id: "support",
    switches: [],
    primary: "support_requests.manage",
    permissions: ["support_requests.manage"],
    hint: "طلبات دعم الأفراد والمؤسسات.",
    label: fixed(navLabel("support_requests.manage")),
  },
  {
    id: "reports",
    switches: [],
    primary: "reports.view",
    permissions: ["reports.view"],
    hint: "تقارير ولوحات المتابعة.",
    label: fixed(navLabel("reports.view")),
  },
  {
    id: "settings",
    switches: [],
    primary: "settings.manage",
    permissions: ["settings.manage"],
    hint: "إعدادات الموقع وبيانات التواصل وحالة الموقع.",
    sensitive: true,
    label: fixed(navLabel("settings.manage")),
  },
];

/** Permissions that are never part of a module choice (administrator-only or deferred). */
export const nonDelegablePermissions: readonly DashboardPermission[] =
  allPermissions.filter(
    (permission) =>
      dashboardModuleByPermission[permission].delegation === "admin-only",
  );

export function isModuleAvailable(
  module: SupervisorModule,
  states: DashboardModuleStates,
): boolean {
  return (
    module.switches.length === 0 ||
    module.switches.some((switchKey) => states[switchKey])
  );
}

export function availableSupervisorModules(
  states: DashboardModuleStates,
): SupervisorModule[] {
  return supervisorModules.filter((module) =>
    isModuleAvailable(module, states),
  );
}

export type ModuleGrantState = "none" | "partial" | "full";

export function moduleGrantState(
  module: SupervisorModule,
  permissions: readonly DashboardPermission[],
): ModuleGrantState {
  const granted = module.permissions.filter((permission) =>
    permissions.includes(permission),
  ).length;
  if (granted === 0) return "none";
  return granted === module.permissions.length ? "full" : "partial";
}

export function grantModule(
  permissions: readonly DashboardPermission[],
  module: SupervisorModule,
): DashboardPermission[] {
  return [...new Set([...permissions, ...module.permissions])];
}

export function revokeModule(
  permissions: readonly DashboardPermission[],
  module: SupervisorModule,
): DashboardPermission[] {
  const removed = new Set<DashboardPermission>([
    ...module.permissions,
    ...(module.advanced?.map((extra) => extra.permission) ?? []),
  ]);
  return permissions.filter((permission) => !removed.has(permission));
}

/** Every account gets the base pages; the form never lets them be unchecked. */
export function withBaseAccess(
  permissions: readonly DashboardPermission[],
): DashboardPermission[] {
  return [...new Set([...basePermissions, ...permissions])];
}

/** Modules the account holds (fully or partly), whether or not they are switched on. */
export function grantedModules(
  permissions: readonly DashboardPermission[],
): SupervisorModule[] {
  return supervisorModules.filter(
    (module) => moduleGrantState(module, permissions) !== "none",
  );
}

/** Modules the account holds grants for although the developer has switched them off. */
export function dormantModules(
  permissions: readonly DashboardPermission[],
  states: DashboardModuleStates,
): SupervisorModule[] {
  return supervisorModules.filter(
    (module) =>
      !isModuleAvailable(module, states) &&
      moduleGrantState(module, permissions) !== "none",
  );
}

/** New grants may only come from modules that are switched on; stored ones stay as they are. */
export function blockedNewGrants(
  next: readonly DashboardPermission[],
  previous: readonly DashboardPermission[],
  states: DashboardModuleStates,
): DashboardPermission[] {
  const unavailable = supervisorModules.filter(
    (module) => !isModuleAvailable(module, states),
  );
  return next.filter(
    (permission) =>
      !previous.includes(permission) &&
      unavailable.some(
        (module) =>
          module.permissions.includes(permission) ||
          module.advanced?.some((extra) => extra.permission === permission),
      ),
  );
}

/** The sidebar entries this account will actually see, computed by the real navigation. */
export function previewNavigationLabels(
  role: "admin" | "editor" | "author" | "reviewer",
  permissions: readonly DashboardPermission[],
  flags: DashboardModuleFlags,
  states: DashboardModuleStates,
): string[] {
  return getDashboardNavigation(
    {
      id: "preview",
      name: "preview",
      email: "preview@example.test",
      role,
      isActive: true,
      dashboardPermissions: permissions,
    },
    flags,
    {},
    undefined,
    { facilityStats: states.facilityStats },
  )
    .filter(
      (item) =>
        (states.donations || !item.href.startsWith("/dashboard/donations")) &&
        (states.testimonials ||
          !item.href.startsWith("/dashboard/testimonials")),
    )
    .map((item) => item.label);
}
