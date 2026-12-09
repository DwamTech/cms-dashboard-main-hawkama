import { readdirSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { disabledDashboardModuleFlags } from "@/core/config/dashboard-module-flags";
import type { AdminSummary } from "@/features/auth/domain/auth.contracts";
import type { RequestActivity } from "@/features/request-activity/request-activity.contracts";
import { BinqasimSupportProvider } from "@/features/website/deployment-context";
import { AdminShell } from "./admin-shell";
import { getDashboardNavigation } from "./dashboard-navigation";

const fixture = vi.hoisted(() => ({
  pathname: "/dashboard",
  categories: [] as string[],
  activity: undefined as RequestActivity | undefined,
  brand: {
    name: "Sample Organization",
    shortName: "SO",
    logo: "/branding/sample.png",
    darkLogo: "/branding/sample.png",
    logoMark: "/branding/sample.png",
  },
}));
vi.mock("next/navigation", () => ({
  usePathname: () => fixture.pathname,
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) =>
    createElement("img", { src, alt }),
}));
vi.mock("@/design-system/theme/theme.config", () => ({
  themeConfig: { brand: fixture.brand, layout: { direction: "rtl" } },
}));
vi.mock("@/features/request-activity/request-activity.client", () => ({
  useRequestActivity: () => ({
    data: fixture.activity,
    loading: false,
    error: false,
    retry: () => {},
  }),
  RequestActivityProvider: ({
    categories,
    children,
  }: {
    categories: string[];
    children: React.ReactNode;
  }) => {
    fixture.categories = categories;
    return children;
  },
}));

const admin: AdminSummary = {
  id: "a",
  name: "Sample Manager",
  email: "manager@example.test",
  role: "admin",
  isActive: true,
  dashboardPermissions: [],
};
const activity: RequestActivity = {
  categories: {
    individual: {
      total: 20,
      new: 7,
      recent: [
        { id: 1, request_number: "SYN-1", status: "pending", created_at: null },
      ],
    },
    institutional: { total: 4, new: 2, recent: [] },
  },
  failed: [],
};

/**
 * Every protected page family: its path and why it is (or is not) gated.
 * Presentation is identical for all of them; the notes list the business /
 * permission / module gating that legitimately remains.
 */
const ROUTE_FAMILIES: Record<string, { path: string; gate: string }> = {
  account: { path: "/dashboard/account", gate: "signed-in user" },
  "activity-articles": {
    path: "/dashboard/activity-articles",
    gate: "module activities + activities.manage",
  },
  "activity-sections": {
    path: "/dashboard/activity-sections",
    gate: "module activities + activities.manage",
  },
  applications: {
    path: "/dashboard/applications",
    gate: "module applications",
  },
  articles: {
    path: "/dashboard/articles",
    gate: "module articles + articles.manage",
  },
  books: { path: "/dashboard/books", gate: "books.manage" },
  comments: { path: "/dashboard/comments", gate: "module comments" },
  dissertations: {
    path: "/dashboard/dissertations",
    gate: "module dissertations + dissertations.manage",
  },
  donations: {
    path: "/dashboard/donations",
    gate: "donations module (404 when off)",
  },
  "facility-stats": {
    path: "/dashboard/facility-stats",
    gate: "settings.manage",
  },
  feedback: { path: "/dashboard/feedback", gate: "module feedback" },
  "gallery-media": {
    path: "/dashboard/gallery-media",
    gate: "module galleryMedia + gallery.manage",
  },
  governance: {
    path: "/dashboard/governance",
    gate: "module governance + books.manage",
  },
  "governance-documents": {
    path: "/dashboard/governance-documents",
    gate: "Bin Qasim governance documents (project business)",
  },
  "hadith-cards": {
    path: "/dashboard/hadith-cards",
    gate: "module hadithCards + hadith_cards.manage",
  },
  "hadith-discussions": {
    path: "/dashboard/hadith-discussions",
    gate: "module hadithDiscussions + hadith_discussions.manage",
  },
  ijazat: {
    path: "/dashboard/ijazat",
    gate: "module ijazat + ijazat.manage",
  },
  library: {
    path: "/dashboard/library",
    gate: "module library + books.manage",
  },
  "library-alpha-indexes": {
    path: "/dashboard/library-alpha-indexes",
    gate: "module libraryAlphaIndexes",
  },
  "library-indexes": {
    path: "/dashboard/library-indexes",
    gate: "module libraryIndexes",
  },
  "library-subject-indexes": {
    path: "/dashboard/library-subject-indexes",
    gate: "module librarySubjectIndexes",
  },
  listening: {
    path: "/dashboard/listening",
    gate: "module listening + listening.manage",
  },
  "no-access": {
    path: "/dashboard/no-access",
    gate: "none (landing for blocked modules)",
  },
  pages: { path: "/dashboard/pages", gate: "module pages + pages.view" },
  programs: {
    path: "/dashboard/programs",
    gate: "module programs + books.manage",
  },
  publications: {
    path: "/dashboard/publications",
    gate: "TouristMecca profile + module library",
  },
  reports: { path: "/dashboard/reports", gate: "reports.view" },
  "scientific-fatwas": {
    path: "/dashboard/scientific-fatwas",
    gate: "module scientificFatwas",
  },
  "scientific-videos": {
    path: "/dashboard/scientific-videos",
    gate: "module scientificVideos + visuals.manage",
  },
  sections: {
    path: "/dashboard/sections",
    gate: "module sections + sections.manage",
  },
  settings: { path: "/dashboard/settings", gate: "settings.manage" },
  supervisors: { path: "/dashboard/supervisors", gate: "admin / developer" },
  "support-requests": {
    path: "/dashboard/support-requests",
    gate: "support_requests.manage; list capabilities follow the backend",
  },
  testimonials: {
    path: "/dashboard/testimonials",
    gate: "module articles + testimonials switch",
  },
  "tour-guides": { path: "/dashboard/tour-guides", gate: "module tourGuides" },
  tourism: { path: "/dashboard/tourism", gate: "module tourism" },
  visuals: {
    path: "/dashboard/visuals",
    gate: "module legacyVisuals + visuals.manage",
  },
  "volunteer-resources": {
    path: "/dashboard/volunteer-resources",
    gate: "TouristMecca profile",
  },
  website: { path: "/dashboard/website", gate: "TouristMecca profile" },
};

function render(path: string, binqasim: boolean, who: AdminSummary = admin) {
  fixture.pathname = path;
  const navigation = getDashboardNavigation(
    who,
    { ...disabledDashboardModuleFlags },
    {},
    { individual: true, institutional: true },
  );
  return renderToStaticMarkup(
    <BinqasimSupportProvider enabled={binqasim}>
      <AdminShell admin={who} navigation={navigation} onLogout={() => {}}>
        <p>PAGE-BODY</p>
      </AdminShell>
    </BinqasimSupportProvider>,
  );
}

beforeEach(() => {
  fixture.categories = [];
  fixture.activity = activity;
  fixture.brand.name = "Sample Organization";
  fixture.brand.logo = "/branding/sample.png";
});

describe("one shell for every page family and every site profile", () => {
  const families = Object.entries(ROUTE_FAMILIES);

  it.each(
    families.flatMap(
      ([name, { path }]) =>
        [
          [name, path, false],
          [name, path, true],
        ] as const,
    ),
  )(
    "%s (%s) renders the same shell — binqasim profile: %s",
    (_name, path, binqasim) => {
      const html = render(path, binqasim);
      expect(html).toContain("PAGE-BODY");
      // Header: configured organization + logo, account menu, breadcrumbs.
      expect(html).toContain(`aria-label="لوحة إدارة ${fixture.brand.name}"`);
      expect(html).toContain(`src="${fixture.brand.logo}"`);
      expect(html).toContain("مرحبًا بفريق الإدارة");
      expect(html).toContain("حسابي");
      expect(html).not.toContain("Sample Manager</span>");
      // Sidebar numbering: the support group totals its children (7 + 2).
      expect(html).toContain("إدارة طلبات الدعم، 9 طلبات جديدة");
      // Activity rail wherever the shell shows request destinations.
      expect(html).toContain('aria-label="آخر النشاطات"');
      expect(fixture.categories).toEqual(
        expect.arrayContaining(["individual", "institutional"]),
      );
    },
  );

  it("the active support destination expands and numbers each queue", () => {
    const html = render("/dashboard/support-requests", false);
    expect(html).toContain("7 طلبات جديدة");
    expect(html).toContain("2 طلبات جديدة");
  });

  it("shows the same shell on two sites differing only in branding data", () => {
    const strip = (html: string) =>
      html.replace(
        /Sample Organization|Other Organization|\/branding\/[a-z]+\.png/g,
        "BRAND",
      );
    const first = strip(render("/dashboard/articles", false));
    fixture.brand.name = "Other Organization";
    fixture.brand.logo = "/branding/other.png";
    const second = strip(render("/dashboard/articles", true));
    expect(second).toBe(first);
    expect(render("/dashboard/articles", true)).toContain("Other Organization");
    expect(render("/dashboard/articles", true)).not.toContain(
      "Sample Organization",
    );
  });

  it("keeps authorization: no request destinations means no counts or rail, same header", () => {
    const editor: AdminSummary = {
      ...admin,
      role: "editor",
      dashboardPermissions: ["dashboard.view"],
    };
    for (const binqasim of [false, true]) {
      const html = render("/dashboard/articles", binqasim, editor);
      expect(fixture.categories).toEqual([]);
      expect(html).not.toContain('aria-label="آخر النشاطات"');
      expect(html).not.toContain("طلبات جديدة");
      expect(html).toContain(`aria-label="لوحة إدارة ${fixture.brand.name}"`);
      expect(html).toContain("حسابي");
    }
  });

  it("a delegated support manager and the developer account both get the activity rail", () => {
    const delegated: AdminSummary = {
      ...admin,
      role: "reviewer",
      dashboardPermissions: ["dashboard.view", "support_requests.manage"],
    };
    const developer = { ...admin, isDeveloper: true } as AdminSummary;
    for (const who of [delegated, developer]) {
      const html = render("/dashboard/settings", false, who);
      expect(html).toContain('aria-label="آخر النشاطات"');
      expect(fixture.categories).toEqual(
        expect.arrayContaining(["individual", "institutional"]),
      );
    }
  });
});

describe("no presentation gate on the project name or the route", () => {
  const read = (path: string) =>
    readFileSync(new URL(path, import.meta.url), "utf8");

  it.each([
    "./admin-shell.tsx",
    "./admin-header.tsx",
    "./admin-sidebar.tsx",
    "./mobile-navigation.tsx",
    "../../../features/request-activity/activity-timeline.tsx",
    "../../../features/request-activity/request-activity-navigation.tsx",
    "../../../features/feedback/components/feedback-management-view.tsx",
    "../../../features/feedback/components/feedback-detail-view.tsx",
  ])("%s has no deployment-name or home-route branch", (file) => {
    const source = read(file);
    expect(source).not.toMatch(
      /useBinqasimSupportReports|BINQASIM_SUPPORT_DEPLOYMENT/,
    );
    expect(source).not.toMatch(/pathname\s*===\s*["']\/dashboard["']/);
    expect(source).not.toMatch(/usePathname\(\)\s*===/);
  });

  it("scopes no shared stylesheet to a project name", () => {
    for (const file of [
      "./admin-shell.module.css",
      "./admin-header.module.css",
      "../../../features/feedback/components/feedback.module.css",
    ])
      expect(read(file)).not.toMatch(/\.binqasim/i);
  });
});

describe("route coverage matrix", () => {
  const root = new URL("../../../app/(protected)/dashboard/", import.meta.url);
  const families = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_"))
    .map((entry) => entry.name)
    .sort();

  it("documents every protected page family (no silent omissions)", () => {
    expect(Object.keys(ROUTE_FAMILIES).sort()).toEqual(families);
  });

  it("lists every family and the justified exceptions in the coverage document", () => {
    const doc = readFileSync(
      new URL("../../../../docs/dashboard-route-coverage.md", import.meta.url),
      "utf8",
    );
    for (const family of families) expect(doc).toContain(`\`${family}\``);
    expect(doc).toContain("Justified exceptions");
  });

  it("every protected page family is mounted by the one protected layout", () => {
    const layout = readFileSync(
      new URL("../../../app/(protected)/layout.tsx", import.meta.url),
      "utf8",
    );
    expect(layout).toContain("<ProtectedAdminShell");
    expect(layout).not.toContain("<AdminShell");
  });
});
