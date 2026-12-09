"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type CreateAction = {
  pattern: RegExp;
  href: string | ((pathname: string) => string);
  label: string;
};

const createActions: CreateAction[] = [
  {
    pattern: /^\/dashboard\/activity-articles\/[^/]+$/,
    href: "/dashboard/activity-articles/new",
    label: "إضافة مقال",
  },
  {
    pattern: /^\/dashboard\/activity-sections\/[^/]+$/,
    href: "/dashboard/activity-sections/new",
    label: "إضافة قسم نشاط",
  },
  {
    pattern: /^\/dashboard\/applications\/[^/]+\/[^/]+$/,
    href: (pathname) => `${pathname.split("/").slice(0, 4).join("/")}/new`,
    label: "إضافة طلب",
  },
  {
    pattern: /^\/dashboard\/books\/series\/[^/]+$/,
    href: "/dashboard/books/new",
    label: "إضافة كتاب",
  },
  {
    pattern: /^\/dashboard\/books\/[^/]+$/,
    href: "/dashboard/books/new",
    label: "إضافة كتاب",
  },
  {
    pattern: /^\/dashboard\/dissertations\/[^/]+$/,
    href: "/dashboard/dissertations/new",
    label: "إضافة رسالة علمية",
  },
  {
    pattern: /^\/dashboard\/governance\/[^/]+$/,
    href: "/dashboard/governance/new",
    label: "إضافة مادة حوكمة",
  },
  {
    pattern: /^\/dashboard\/library-alpha-indexes\/[^/]+$/,
    href: "/dashboard/library-alpha-indexes/new",
    label: "إضافة فهرس ألفبائي",
  },
  {
    pattern: /^\/dashboard\/library-subject-indexes\/[^/]+$/,
    href: "/dashboard/library-subject-indexes/new",
    label: "إضافة فهرس موضوعي",
  },
  {
    pattern: /^\/dashboard\/library\/[^/]+$/,
    href: "/dashboard/library/new",
    label: "إضافة مصنّف",
  },
  {
    pattern: /^\/dashboard\/listening\/sessions\/[^/]+$/,
    href: "/dashboard/listening/sessions/new",
    label: "إضافة مجلس",
  },
  {
    pattern: /^\/dashboard\/listening\/[^/]+$/,
    href: "/dashboard/listening/new",
    label: "إضافة سلسلة",
  },
  {
    pattern: /^\/dashboard\/pages\/[^/]+$/,
    href: "/dashboard/pages/new",
    label: "إضافة صفحة",
  },
  {
    pattern: /^\/dashboard\/programs\/[^/]+$/,
    href: "/dashboard/programs/new",
    label: "إضافة برنامج",
  },
  {
    pattern: /^\/dashboard\/scientific-fatwas\/[^/]+$/,
    href: "/dashboard/scientific-fatwas/new",
    label: "إضافة مسألة",
  },
  {
    pattern: /^\/dashboard\/scientific-videos\/[^/]+$/,
    href: "/dashboard/scientific-videos/new",
    label: "إضافة مادة مرئية",
  },
  {
    pattern: /^\/dashboard\/sections\/[^/]+$/,
    href: "/dashboard/sections/new",
    label: "إضافة قسم",
  },
  {
    pattern: /^\/dashboard\/supervisors\/[^/]+$/,
    href: "/dashboard/supervisors/new",
    label: "إضافة مشرف",
  },
  {
    pattern: /^\/dashboard\/testimonials\/[^/]+$/,
    href: "/dashboard/testimonials/new",
    label: "إضافة مادة",
  },
  {
    pattern: /^\/dashboard\/tour-guides\/guides\/[^/]+$/,
    href: "/dashboard/tour-guides/guides/new",
    label: "إضافة مرشد سياحي",
  },
  {
    pattern: /^\/dashboard\/visuals\/(?!new$)[^/]+$/,
    href: "/dashboard/visuals/new",
    label: "إضافة مرئية",
  },
];

export function ContextualHeroActions({ children }: { children?: ReactNode }) {
  const pathname = usePathname();
  const action = createActions.find(({ pattern }) => pattern.test(pathname));

  if (!children && !action) return null;

  return (
    <div className="ui-page-hero__actions">
      {children}
      {action && (
        <Link
          className="ui-button ui-button--primary ui-focus"
          href={
            typeof action.href === "function"
              ? action.href(pathname)
              : action.href
          }
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
