import {
  adminOnlyDashboardModules,
  dashboardRouteAliases,
  dashboardModules,
} from "../../../core/authorization/dashboard-modules";
import { dashboardCopy } from "../../../core/config/dashboard-copy";

export type DashboardBreadcrumb = {
  label: string;
  href?: string;
};

const staticRoutes = new Map<string, string>([
  ["/dashboard/donations/categories", "تصنيفات مشاريع التبرعات"],
  ["/dashboard/donations/categories/new", "إضافة تصنيف تبرعات"],
  ["/dashboard/donations/projects", "مشاريع التبرعات"],
  ["/dashboard", dashboardCopy.common.dashboard],
  ["/dashboard/account", dashboardCopy.common.account],
  ["/dashboard/no-access", "غير مصرح"],
]);

const childLabels: Record<
  string,
  { detail: string; create: string; edit: string }
> = {
  sections: {
    detail: dashboardCopy.modules.sections.pages.detail,
    create: dashboardCopy.modules.sections.pages.create,
    edit: dashboardCopy.modules.sections.pages.edit,
  },
  supervisors: {
    detail: dashboardCopy.modules.supervisors.pages.detail,
    create: dashboardCopy.modules.supervisors.pages.create,
    edit: dashboardCopy.modules.supervisors.pages.edit,
  },
  visuals: {
    detail: dashboardCopy.modules.visuals.pages.detail,
    create: dashboardCopy.modules.visuals.pages.create,
    edit: dashboardCopy.modules.visuals.pages.edit,
  },
  articles: {
    detail: dashboardCopy.modules.articles.pages.detail,
    create: dashboardCopy.modules.articles.pages.create,
    edit: dashboardCopy.modules.articles.pages.edit,
  },
  testimonials: {
    detail: "تفاصيل مادة قالوا عنا",
    create: "إضافة مادة",
    edit: "تعديل المادة",
  },
  "activity-articles": {
    detail: "تفاصيل مقال النشاط",
    create: "إضافة مقال",
    edit: "تعديل المقال",
  },
  "activity-sections": {
    detail: "تفاصيل قسم النشاط",
    create: "إضافة قسم",
    edit: "تعديل القسم",
  },
  books: {
    detail: dashboardCopy.modules.books.pages.detail,
    create: dashboardCopy.modules.books.pages.create,
    edit: dashboardCopy.modules.books.pages.edit,
  },
  library: {
    detail: "تفاصيل المصنَّف",
    create: "إضافة مصنَّف",
    edit: "تعديل المصنَّف",
  },
  dissertations: {
    detail: "تفاصيل الرسالة العلمية",
    create: "إضافة رسالة علمية",
    edit: "تعديل الرسالة العلمية",
  },
  listening: {
    detail: "تفاصيل سلسلة السماع",
    create: "إضافة سلسلة سماع",
    edit: "تعديل سلسلة السماع",
  },
  "hadith-cards": {
    detail: "إدارة مشروع البطاقات",
    create: "إضافة مشروع بطاقات",
    edit: "تعديل مشروع البطاقات",
  },
  "scientific-fatwas": {
    detail: "تفاصيل المسألة العلمية",
    create: "إضافة مسألة علمية",
    edit: "تعديل المسألة العلمية",
  },
  "scientific-videos": {
    detail: "تفاصيل المادة المرئية",
    create: "إضافة مادة مرئية",
    edit: "تعديل المادة المرئية",
  },
  "library-indexes": {
    detail: "تفاصيل طلب السجل",
    create: "",
    edit: "",
  },
  comments: {
    detail: "تفاصيل التعليق",
    create: "",
    edit: "",
  },
  "tour-guides": {
    detail: "تفاصيل طلب الرحلة",
    create: "إضافة مرشد سياحي",
    edit: "تعديل المرشد السياحي",
  },
  "support-requests": {
    detail: "تفاصيل طلب الدعم",
    create: "",
    edit: "",
  },
  governance: {
    detail: "تفاصيل الكتاب",
    create: "إضافة كتاب",
    edit: "تعديل الكتاب",
  },
  programs: {
    detail: "تفاصيل الكتاب",
    create: "إضافة كتاب",
    edit: "تعديل الكتاب",
  },
};

const applicationLabels: Record<string, string> = {
  members: "عضوية الجمعية",
  volunteers: "متطوعو الجمعية",
  guides: "الإرشاد السياحي",
  jobs: "طلبات التوظيف",
};

const reportLabels: Record<string, string> = {
  content: "المحتوى والنشر",
  users: "المستخدمون",
  support: "الدعم والطلبات",
  feedback: "الرضا والملاحظات",
  files: "الملفات والتخزين",
  seo: "تحسين الظهور",
};

const moduleRoutes = dashboardModules
  .filter(
    (module) =>
      module.route !== undefined && module.navigationLabel !== undefined,
  )
  .map((module) => ({
    route: module.route as string,
    label: module.navigationLabel as string,
  }))
  .sort((left, right) => right.route.length - left.route.length);

for (const dashboardModule of adminOnlyDashboardModules) {
  moduleRoutes.push({
    route: dashboardModule.route,
    label: dashboardModule.navigationLabel,
  });
}
for (const dashboardModule of dashboardRouteAliases) {
  if (dashboardModule.id === "fatwa-inbox") continue;
  moduleRoutes.push({
    route: dashboardModule.route,
    label: dashboardModule.label,
  });
}
moduleRoutes.push(
  {
    route: "/dashboard/activity-sections",
    label: "إدارة أقسام الأنشطة والفعاليات",
  },
  {
    route: "/dashboard/programs",
    label: "إدارة البرامج والأنشطة",
  },
  {
    route: "/dashboard/books",
    label: dashboardCopy.modules.books.navigation,
  },
);
moduleRoutes.sort((left, right) => right.route.length - left.route.length);

export function getDashboardBreadcrumbs(
  pathname: string,
): DashboardBreadcrumb[] {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  if (normalized === "/dashboard/donations/records")
    return [{ label: "سجلات التبرعات" }];
  if (/^\/dashboard\/donations\/records\/[^/]+$/.test(normalized))
    return [
      { label: "سجلات التبرعات", href: "/dashboard/donations/records" },
      { label: "تفاصيل سجل التبرع" },
    ];
  if (
    /^\/dashboard\/donations\/donors\/[1-9]\d*\/contributions\/[^/]+$/.test(
      normalized,
    )
  )
    return [
      { label: "المتبرعون", href: "/dashboard/donations/donors" },
      { label: "تفاصيل مساهمة المتبرع" },
    ];
  if (normalized === "/dashboard/donations/donors")
    return [{ label: "المتبرعون" }];
  if (
    /^\/dashboard\/donations\/donors\/[1-9]\d*(?:\/contributions)?$/.test(
      normalized,
    )
  )
    return [
      { label: "المتبرعون", href: "/dashboard/donations/donors" },
      {
        label: normalized.endsWith("/contributions")
          ? "مساهمات المتبرع"
          : "بيانات المتبرع",
      },
    ];
  if (normalized === "/dashboard/donations/projects/new")
    return [{ label: "إضافة مشروع تبرعات" }];
  if (/^\/dashboard\/donations\/projects\/[1-9]\d*\/media$/.test(normalized))
    return [
      { label: "مشاريع التبرعات", href: "/dashboard/donations/projects" },
      { label: "وسائط المشروع" },
    ];
  if (
    /^\/dashboard\/donations\/projects\/[1-9]\d*(?:\/edit)?$/.test(normalized)
  )
    return [
      { label: "مشاريع التبرعات", href: "/dashboard/donations/projects" },
      {
        label: normalized.endsWith("/edit")
          ? "تعديل المشروع"
          : "تفاصيل المشروع",
      },
    ];
  if (/^\/dashboard\/donations\/categories\/[1-9]\d*\/edit$/.test(normalized))
    return [
      {
        label: "تصنيفات مشاريع التبرعات",
        href: "/dashboard/donations/categories",
      },
      { label: "تعديل التصنيف" },
    ];
  const staticLabel = staticRoutes.get(normalized);
  if (staticLabel) return [{ label: staticLabel }];

  const parent = moduleRoutes.find(
    (module) =>
      normalized === module.route || normalized.startsWith(`${module.route}/`),
  );
  if (!parent)
    return [{ label: dashboardCopy.common.dashboard, href: "/dashboard" }];
  if (normalized === parent.route) return [{ label: parent.label }];

  const moduleKey = parent.route.split("/").at(-1) ?? "";
  const labels = childLabels[moduleKey];
  const remainder = normalized.slice(parent.route.length + 1).split("/");
  let childLabel = "التفاصيل";

  if (
    (moduleKey === "governance" || moduleKey === "programs") &&
    remainder[0] === "categories"
  ) {
    childLabel = dashboardCopy.modules.sections.navigation;
  } else if (moduleKey === "books" && remainder[0] === "series") {
    childLabel =
      remainder.length > 1
        ? dashboardCopy.modules.books.series.detail
        : dashboardCopy.modules.books.series.manage;
  } else if (moduleKey === "applications") {
    const applicationLabel = applicationLabels[remainder[0] ?? ""] ?? "الطلبات";
    childLabel =
      remainder[1] === "new"
        ? `إضافة — ${applicationLabel}`
        : remainder.at(-1) === "edit"
          ? `تعديل — ${applicationLabel}`
          : remainder.length > 1
            ? `تفاصيل — ${applicationLabel}`
            : applicationLabel;
  } else if (moduleKey === "reports") {
    childLabel = reportLabels[remainder[0] ?? ""] ?? "تفاصيل التقرير";
  } else if (moduleKey === "tour-guides") {
    if (remainder[0] === "guides") {
      childLabel =
        remainder[1] === "new"
          ? "إضافة مرشد سياحي"
          : remainder.at(-1) === "edit"
            ? "تعديل المرشد السياحي"
            : remainder.length > 1
              ? "تفاصيل المرشد السياحي"
              : "إدارة المرشدين السياحيين";
    } else {
      childLabel = remainder.length > 1 ? "تفاصيل طلب الرحلة" : "إدارة الطلبات";
    }
  } else if (
    moduleKey === "support-requests" &&
    (remainder[0] === "individual" || remainder[0] === "institutional")
  ) {
    // The list pages are not "details": name the request type and, for a
    // request page, keep the type list as the middle crumb.
    const kindLabel =
      remainder[0] === "individual"
        ? "إدارة دعم الأفراد"
        : "إدارة دعم المؤسسات";
    const listRoute = `${parent.route}/${remainder[0]}`;
    if (remainder.length === 1)
      return [
        { label: parent.label, href: parent.route },
        { label: kindLabel },
      ];
    return [
      { label: parent.label, href: parent.route },
      { label: kindLabel, href: listRoute },
      {
        label:
          remainder[0] === "individual"
            ? "تفاصيل طلب الأفراد"
            : "تفاصيل طلب المؤسسة",
      },
    ];
  } else if (moduleKey === "scientific-fatwas" && remainder[0] === "inbox") {
    childLabel = remainder.length > 1 ? "مراجعة سؤال الفتوى" : "صندوق الأسئلة";
  } else if (
    moduleKey === "scientific-fatwas" &&
    remainder[0] === "categories"
  ) {
    childLabel = "إدارة قائمة التصنيفات";
  } else if (remainder[0] === "new") {
    childLabel = labels?.create ?? "إضافة";
  } else if (remainder.at(-1) === "edit") {
    childLabel = labels?.edit ?? "التعديل";
  } else {
    childLabel = labels?.detail ?? "التفاصيل";
  }

  return [{ label: parent.label, href: parent.route }, { label: childLabel }];
}
