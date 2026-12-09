import {
  canAccessDashboardRoute,
  isDashboardAdmin,
} from "../../../core/authorization/dashboard-access";
import {
  adminOnlyDashboardModules,
  dashboardRouteAliases,
  dashboardModules,
} from "../../../core/authorization/dashboard-modules";
import {
  disabledDashboardModuleFlags,
  type DashboardFeatureModule,
  type DashboardModuleFlags,
} from "../../../core/config/dashboard-module-flags";
import type { AdminSummary } from "../../../features/auth/domain/auth.contracts";
import type { DashboardPendingReviewCounts } from "../../../features/dashboard-notifications/domain/pending-review-counts.contracts";
import { joinApplicationTypes } from "@/features/join-applications/join-applications.contracts";
import type { JoinNavigationVisibility } from "@/server/modules/join-navigation";

import type { NavigationItem } from "./admin-shell";

const dashboardNavigationEntries: Array<
  NavigationItem & {
    navigationOrder: number | undefined;
    featureFlag?: DashboardFeatureModule;
  }
> = [
  ...dashboardModules
    .filter(
      (module) =>
        module.integration === "available" &&
        module.permission !== "sections.manage" &&
        module.route !== undefined &&
        module.navigationLabel !== undefined,
    )
    .map((module) => ({
      id: module.route?.split("/").at(-1) ?? module.permission,
      label: module.navigationLabel ?? module.label,
      href: module.route ?? "/dashboard",
      navigationOrder: module.navigationOrder,
      ...(module.featureFlag ? { featureFlag: module.featureFlag } : {}),
      ...(module.permission === "donations.projects.view"
        ? {
            children: [
              {
                id: "donations-overview",
                label: "نظرة عامة",
                href: "/dashboard/donations",
              },
              {
                id: "donations-projects",
                label: "المشاريع",
                href: "/dashboard/donations/projects",
              },
              {
                id: "donations-categories",
                label: "التصنيفات",
                href: "/dashboard/donations/categories",
              },
              {
                id: "donations-donors",
                label: "المتبرعون",
                href: "/dashboard/donations/donors",
              },
              {
                id: "donations-records",
                label: "سجلات التبرعات",
                href: "/dashboard/donations/records",
              },
            ],
          }
        : {}),
      ...(module.permission === "activities.manage"
        ? {
            label: "إدارة الفعاليات والأنشطة",
            children: [
              {
                id: "activity-sections",
                label: "إدارة أقسام الأنشطة والفعاليات",
                href: "/dashboard/activity-sections",
              },
              {
                id: "activity-articles-management",
                label: "إدارة المقالات",
                href: "/dashboard/activity-articles",
              },
            ],
          }
        : {}),
      ...(module.permission === "tour_guides.manage"
        ? {
            children: [
              {
                id: "tour-guides-overview",
                label: "نظرة عامة",
                href: "/dashboard/tour-guides",
              },
              {
                id: "tour-guides-management",
                label: "إدارة المرشدين السياحيين",
                href: "/dashboard/tour-guides/guides",
              },
              {
                id: "tour-requests-management",
                label: "إدارة الطلبات",
                href: "/dashboard/tour-guides/requests",
              },
            ],
          }
        : {}),
      ...(module.permission === "support_requests.manage"
        ? {
            children: [
              {
                id: "individual-support-requests",
                label: "إدارة دعم الأفراد",
                href: "/dashboard/support-requests/individual",
              },
              {
                id: "institutional-support-requests",
                label: "إدارة دعم المؤسسات",
                href: "/dashboard/support-requests/institutional",
              },
            ],
          }
        : {}),
      ...(module.permission === "tourism.guides.manage"
        ? {
            children: [
              {
                id: "tourism-guides",
                label: "المرشدون",
                href: "/dashboard/tourism/guides",
              },
              {
                id: "tourism-tours",
                label: "الجولات",
                href: "/dashboard/tourism/tours",
              },
              {
                id: "tourism-commissions",
                label: "العمولات",
                href: "/dashboard/tourism/commissions",
              },
              {
                id: "tourism-packages",
                label: "الباقات",
                href: "/dashboard/tourism/packages",
              },
              {
                id: "tourism-bookings",
                label: "الحجوزات",
                href: "/dashboard/tourism/bookings",
              },
              {
                id: "tourism-past-trips",
                label: "الرحلات السابقة",
                href: "/dashboard/tourism/past-trips",
              },
              {
                id: "tourism-audit",
                label: "سجل التدقيق",
                href: "/dashboard/tourism/audit-logs",
              },
            ],
          }
        : {}),
    })),
  ...dashboardRouteAliases
    .filter((module) => module.id !== "activity-articles")
    .map((module) => ({
      id: module.id,
      label: module.label,
      href: module.route,
      navigationOrder: module.navigationOrder,
      featureFlag: module.featureFlag,
    })),
  {
    id: "programs",
    label: "إدارة البرامج والأنشطة",
    href: "/dashboard/programs",
    navigationOrder: 16,
    featureFlag: "programs",
  },
  {
    id: "facility-stats",
    label: "إحصائيات المنشأة",
    href: "/dashboard/facility-stats",
    navigationOrder: 38,
  },
  {
    id: "email-management",
    label: "إدارة الإيميل",
    // The real address is the site's webmail link from contact settings; the
    // shell fills it in and hides the item while it is empty.
    href: "",
    external: true,
    navigationOrder: 39,
  },
  ...adminOnlyDashboardModules.map((module) => ({
    id: module.id,
    label: module.navigationLabel,
    href: module.route,
    navigationOrder: module.navigationOrder,
    ...(module.featureFlag ? { featureFlag: module.featureFlag } : {}),
    ...(module.id === "applications"
      ? {
          children: [
            {
              id: "applications-overview",
              label: "نظرة عامة",
              href: module.route,
            },
            {
              id: "applications-members",
              label: "عضوية الجمعية",
              href: `${module.route}/members`,
            },
            {
              id: "applications-volunteers",
              label: "متطوعو الجمعية",
              href: `${module.route}/volunteers`,
            },
            {
              id: "applications-guides",
              label: "الإرشاد السياحي",
              href: `${module.route}/guides`,
            },
            {
              id: "applications-jobs",
              label: "طلبات التوظيف",
              href: `${module.route}/jobs`,
            },
          ],
        }
      : module.id === "reports"
        ? {
            children: [
              {
                id: "reports-overview",
                label: "نظرة عامة",
                href: module.route,
              },
              {
                id: "reports-content",
                label: "المحتوى والنشر",
                href: `${module.route}/content`,
              },
              {
                id: "reports-users",
                label: "المستخدمون",
                href: `${module.route}/users`,
              },
              {
                id: "reports-support",
                label: "الدعم والطلبات",
                href: `${module.route}/support`,
              },
              {
                id: "reports-feedback",
                label: "الرضا والملاحظات",
                href: `${module.route}/feedback`,
              },
              {
                id: "reports-files",
                label: "الملفات والتخزين",
                href: `${module.route}/files`,
              },
              {
                id: "reports-seo",
                label: "تحسين الظهور",
                href: `${module.route}/seo`,
              },
            ],
          }
        : {}),
  })),
];

const dashboardNavigation: readonly (NavigationItem & {
  featureFlag?: DashboardFeatureModule;
})[] = dashboardNavigationEntries
  .sort(
    (left, right) =>
      (left.navigationOrder ?? Number.MAX_SAFE_INTEGER) -
      (right.navigationOrder ?? Number.MAX_SAFE_INTEGER),
  )
  .map(({ id, label, href, children, external, featureFlag }) => ({
    id,
    label,
    href,
    ...(children ? { children } : {}),
    ...(external ? { external } : {}),
    ...(featureFlag ? { featureFlag } : {}),
  }));

function pendingReviewNotification(
  item: Pick<NavigationItem, "id">,
  counts: DashboardPendingReviewCounts,
): NavigationItem["notification"] | undefined {
  const count =
    item.id === "library-indexes"
      ? counts.libraryIndexes
      : item.id === "comments"
        ? counts.comments
        : item.id === "tour-guides"
          ? counts.tourRequestsNew
          : undefined;

  if (typeof count !== "number" || !Number.isSafeInteger(count) || count <= 0)
    return undefined;

  return {
    count,
    label:
      item.id === "comments"
        ? "تعليقات بانتظار المراجعة"
        : item.id === "tour-guides"
          ? "طلبات رحلات جديدة"
          : "طلبات بانتظار المراجعة",
  };
}

function withChildNotifications(
  children: NavigationItem[] | undefined,
  counts: DashboardPendingReviewCounts,
): NavigationItem[] | undefined {
  if (!children) return undefined;
  return children.map((child) => {
    if (
      child.id !== "tour-requests-management" ||
      typeof counts.tourRequestsNew !== "number" ||
      counts.tourRequestsNew <= 0
    ) {
      return child;
    }
    return {
      ...child,
      notification: {
        count: counts.tourRequestsNew,
        label: "طلبات رحلات جديدة",
      },
    };
  });
}

export function getDashboardNavigation(
  actor: AdminSummary,
  moduleFlags: DashboardModuleFlags = disabledDashboardModuleFlags,
  pendingReviewCounts: DashboardPendingReviewCounts = {},
  supportVisibility: { individual: boolean; institutional: boolean } = {
    individual: true,
    institutional: true,
  },
  sidebarVisibility: { facilityStats?: boolean; joinNavigation?: JoinNavigationVisibility } = {},
): NavigationItem[] {
  const navigation = dashboardNavigation
    .filter(
      (item) =>
        (item.featureFlag === undefined || moduleFlags[item.featureFlag]) &&
        (item.id !== "facility-stats" || sidebarVisibility.facilityStats !== false) &&
        !(
          item.id === "support-requests" &&
          !supportVisibility.individual &&
          !supportVisibility.institutional
        ) &&
        !(
          item.id === "fatwa-inbox" &&
          canAccessDashboardRoute(actor, "/dashboard/scientific-fatwas")
        ) &&
        (item.external
          ? isDashboardAdmin(actor)
          : canAccessDashboardRoute(actor, item.href) ||
            (item.id === "donations" &&
              (canAccessDashboardRoute(
                actor,
                "/dashboard/donations/categories",
              ) ||
                canAccessDashboardRoute(actor, "/dashboard/donations/donors") ||
                canAccessDashboardRoute(
                  actor,
                  "/dashboard/donations/records",
                )))),
    )
    .map((item) => {
      const notification = pendingReviewNotification(item, pendingReviewCounts);
      const children = withChildNotifications(
        item.children?.filter(
          (child) =>
            canAccessDashboardRoute(
              actor,
              child.href.split("?")[0] ?? child.href,
            ) &&
            !(
              child.id === "individual-support-requests" &&
              !supportVisibility.individual
            ) &&
            !(
              child.id === "institutional-support-requests" &&
              !supportVisibility.institutional
            ) &&
            !joinApplicationTypes.some((type) =>
              child.id === `applications-${type}` && sidebarVisibility.joinNavigation?.[type] === false,
            ),
        ),
        pendingReviewCounts,
      );
      return {
        id: item.id,
        label: item.label,
        href:
          item.id === "donations"
            ? (children?.[0]?.href ?? item.href)
            : item.href,
        ...(notification ? { notification } : {}),
        ...(children ? { children } : {}),
        ...(item.external ? { external: item.external } : {}),
      };
    });

  const indexLabels: Readonly<Record<string, string>> = {
    "library-subject-indexes": "إدارة الفهرس الموضوعي",
    "library-alpha-indexes": "إدارة الفهرس الألف بائي",
  };
  const indexChildren = navigation
    .filter((item) => Object.hasOwn(indexLabels, item.id))
    .map((item) => ({ ...item, label: indexLabels[item.id]! }));
  const firstIndex = indexChildren[0];

  if (!firstIndex) return navigation;

  return navigation.flatMap((item): NavigationItem[] => {
    if (item.id === firstIndex.id) {
      return [
        {
          id: "library-index-management",
          label: "إدارة الفهارس",
          href: firstIndex.href,
          children: indexChildren,
        },
      ];
    }
    return Object.hasOwn(indexLabels, item.id) ? [] : [item];
  });
}
