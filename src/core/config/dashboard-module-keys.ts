import type { DashboardFeatureModule } from "./dashboard-module-flags";
import { dashboardCopy } from "./dashboard-copy";

/** Every module a developer can switch on or off (feature modules + section modules). */
export type DashboardModuleKey =
  | DashboardFeatureModule
  | "donations"
  | "testimonials"
  | "emailManagement"
  | "facilityStats"
  | "store"
  | "bookings"
  | "aiContent"
  | "aiImages"
  | "aiDocuments"
  | "supportIndividual"
  | "supportInstitutional";

export const dashboardModuleKeys = [
  "articles",
  "activities",
  "pages",
  "sections",
  "governance",
  "programs",
  "applications",
  "feedback",
  "supportIndividual",
  "supportInstitutional",
  "galleryMedia",
  "legacyVisuals",
  "library",
  "dissertations",
  "listening",
  "hadithCards",
  "scientificFatwas",
  "hadithDiscussions",
  "ijazat",
  "scientificVideos",
  "libraryIndexes",
  "librarySubjectIndexes",
  "libraryAlphaIndexes",
  "comments",
  "tourGuides",
  "tourism",
  "donations",
  "testimonials",
  "emailManagement",
  "facilityStats",
  "store",
  "bookings",
  "aiContent",
  "aiImages",
  "aiDocuments",
] as const satisfies readonly DashboardModuleKey[];

export type DashboardModuleStates = Readonly<
  Record<DashboardModuleKey, boolean>
>;

/** A fresh installation shows everything; the developer switches off what a site does not use. */
export const optInModuleKeys = [
  "hadithDiscussions",
  "ijazat",
  "store",
  "bookings",
  "aiContent",
  "aiImages",
  "aiDocuments",
] as const;

export type ModuleAvailability = {
  modules: Record<string, boolean>;
  unavailable?: Record<string, string>;
  runtime_managed?: boolean;
};

export const allModulesOn: DashboardModuleStates = Object.fromEntries(
  dashboardModuleKeys.map((key) => [
    key,
    !optInModuleKeys.some((optIn) => optIn === key),
  ]),
) as DashboardModuleStates;

/** Arabic names and groups for the developer's modules tab. */
export const dashboardModuleCatalog: ReadonlyArray<{
  group: string;
  items: ReadonlyArray<{
    key: DashboardModuleKey;
    label: string;
    hint: string;
  }>;
}> = [
  {
    group: "المحتوى والنشر",
    items: [
      {
        key: "articles",
        label: "الأخبار والمقالات",
        hint: "إدارة الأخبار والمقالات",
      },
      { key: "activities", label: "الأنشطة", hint: "مقالات الأنشطة وأقسامها" },
      { key: "pages", label: "الصفحات", hint: "الصفحات الثابتة" },
      { key: "sections", label: "الأقسام", hint: "أقسام المحتوى" },
      { key: "governance", label: "الحوكمة", hint: "صفحات ومستندات الحوكمة" },
      { key: "programs", label: "البرامج", hint: "البرامج والكتب" },
      {
        key: "testimonials",
        label: "آراء العملاء",
        hint: "الشهادات والتقييمات المنشورة",
      },
      { key: "comments", label: "التعليقات", hint: "مراجعة تعليقات الزوار" },
    ],
  },
  {
    group: "الوسائط",
    items: [
      {
        key: "galleryMedia",
        label: "المعارض والوسائط",
        hint: "معارض الصور ومكتبة الوسائط",
      },
      { key: "legacyVisuals", label: "المرئيات", hint: "المرئيات والمعلّقات" },
      {
        key: "listening",
        label: dashboardCopy.modules.listening.navigation,
        hint: "إيقاف الموديول يخفيه من القائمة الجانبية ويوقف الوصول إليه.",
      },
      {
        key: "scientificVideos",
        label: "الفيديوهات العلمية",
        hint: "مكتبة الفيديو العلمية",
      },
      { key: "hadithCards", label: "بطاقات الحديث", hint: "بطاقات الأحاديث" },
    ],
  },
  {
    group: "المكتبة العلمية",
    items: [
      { key: "library", label: "المكتبة العلمية", hint: "الكتب والمؤلفات" },
      {
        key: "dissertations",
        label: "الرسائل العلمية",
        hint: "الرسائل والأبحاث",
      },
      { key: "scientificFatwas", label: "الفتاوى", hint: "الأسئلة والفتاوى" },
      { key: "ijazat", label: "الإجازات", hint: "إدارة نصوص الإجازات وملفاتها ومقاطعها" },
      { key: "hadithDiscussions", label: "المذاكرات الحديثية", hint: "إدارة المذاكرات وتصنيفاتها ومرفقاتها" },
      { key: "libraryIndexes", label: "فهارس المكتبة", hint: "الفهارس العامة" },
      {
        key: "librarySubjectIndexes",
        label: "الفهارس الموضوعية",
        hint: "فهرسة حسب الموضوع",
      },
      {
        key: "libraryAlphaIndexes",
        label: "الفهارس الهجائية",
        hint: "فهرسة حسب الحرف",
      },
    ],
  },
  {
    group: "الطلبات والتواصل",
    items: [
      {
        key: "supportIndividual",
        label: "إدارة دعم الأفراد",
        hint: "القائمة وإدارة طلبات الأفراد ومرفقاتها",
      },
      {
        key: "supportInstitutional",
        label: "إدارة دعم المؤسسات",
        hint: "القائمة وإدارة طلبات المؤسسات ومرفقاتها",
      },
      {
        key: "feedback",
        label: "الشكاوى والمقترحات",
        hint: "الشكاوى والمقترحات والتقييم",
      },
      {
        key: "applications",
        label: "طلبات الانضمام",
        hint: "التطوع والوظائف والعضوية",
      },
      {
        key: "emailManagement",
        label: "إدارة البريد",
        hint: "قوالب ورسائل البريد",
      },
    ],
  },
  {
    group: "خدمات أخرى",
    items: [
      {
        key: "facilityStats",
        label: "إحصائيات المنشأة",
        hint: "إظهار رابط الصفحة في القائمة الجانبية فقط، دون تعطيل الصفحة أو الإحصائيات",
      },
      {
        key: "donations",
        label: "التبرعات",
        hint: "المشاريع والمتبرعون والتبرعات",
      },
      { key: "tourism", label: "السياحة", hint: "الباقات والحجوزات والرحلات" },
      { key: "tourGuides", label: "المرشدون", hint: "طلبات وملفات المرشدين" },
      {
        key: "store",
        label: "المتجر",
        hint: "إتاحة واجهات الكتالوج والطلبات والتجارة",
      },
      { key: "bookings", label: "الحجوزات", hint: "المواعيد والحجوزات العامة" },
    ],
  },
  {
    group: "الذكاء الاصطناعي",
    items: [
      {
        key: "aiContent",
        label: "توليد المحتوى",
        hint: "إتاحة توليد النصوص بالذكاء الاصطناعي",
      },
      {
        key: "aiImages",
        label: "توليد الصور",
        hint: "إتاحة أدوات توليد الصور",
      },
      {
        key: "aiDocuments",
        label: "ذكاء المستندات",
        hint: "البحث والمحادثة مع المستندات",
      },
    ],
  },
];
