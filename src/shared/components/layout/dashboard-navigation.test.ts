import { describe, expect, it } from "vitest";

import { dashboardCopy } from "@/core/config/dashboard-copy";
import { disabledDashboardModuleFlags } from "@/core/config/dashboard-module-flags";
import { dashboardModuleCatalog } from "@/core/config/dashboard-module-keys";
import { getDashboardNavigation } from "./dashboard-navigation";
import { canAccessDashboardRoute } from "@/core/authorization/dashboard-access";

const actor = {
  id: "2",
  name: "Editor",
  email: "editor@example.com",
  role: "editor" as const,
  isActive: true as const,
  dashboardPermissions: [] as const,
};
describe("dashboard navigation", () => {
  it("hides only the configured application links and retains the overview", () => {
    const admin = { ...actor, role: "admin" as const };
    const flags = { ...disabledDashboardModuleFlags, applications: true };
    const names = (joinNavigation?: { guides?: boolean; jobs?: boolean }) =>
      getDashboardNavigation(admin, flags, {}, undefined, joinNavigation ? { joinNavigation } : {})
        .find(({ id }) => id === "applications")?.children?.map(({ id }) => id);
    expect(names()).toEqual(["applications-overview", "applications-members", "applications-volunteers", "applications-guides", "applications-jobs"]);
    expect(names({ guides: false, jobs: true })).toEqual([
      "applications-overview", "applications-members", "applications-volunteers", "applications-jobs",
    ]);
    expect(getDashboardNavigation(admin, { ...flags, applications: false }).some(({ id }) => id === "applications")).toBe(false);
  });

  it("uses the listening module switch for the sidebar link with the same label", () => {
    const setting = dashboardModuleCatalog.flatMap(({ items }) => items)
      .find(({ key }) => key === "listening");
    const admin = { ...actor, role: "admin" as const };
    const listeningLink = (listening: boolean) => getDashboardNavigation(admin, {
      ...disabledDashboardModuleFlags, listening,
    }).find(({ href }) => href === "/dashboard/listening");
    expect(setting?.label).toBe(dashboardCopy.modules.listening.navigation);
    expect(listeningLink(true)?.label).toBe(setting?.label);
    expect(listeningLink(false)).toBeUndefined();
  });

  it.each([
    [
      true,
      true,
      ["individual-support-requests", "institutional-support-requests"],
    ],
    [true, false, ["individual-support-requests"]],
    [false, true, ["institutional-support-requests"]],
    [false, false, undefined],
  ] as const)(
    "filters both support kinds and their parent (%s/%s)",
    (individual, institutional, expected) => {
      const menu = getDashboardNavigation(
        { ...actor, dashboardPermissions: ["support_requests.manage"] },
        disabledDashboardModuleFlags,
        {},
        { individual, institutional },
      ).find((item) => item.id === "support-requests");
      expect(menu?.children?.map((item) => item.id)).toEqual(expected);
    },
  );

  it("toggles only the facility statistics sidebar link without changing route permissions", () => {
    const manager = { ...actor, dashboardPermissions: ["settings.manage"] as const };
    const navigation = (visible: boolean) => getDashboardNavigation(
      manager,
      disabledDashboardModuleFlags,
      {},
      undefined,
      { facilityStats: visible },
    ).map((item) => item.href);

    expect(navigation(true)).toEqual(["/dashboard/facility-stats", "/dashboard/settings"]);
    expect(navigation(false)).toEqual(["/dashboard/settings"]);
    expect(canAccessDashboardRoute(manager, "/dashboard/facility-stats")).toBe(true);
    expect(canAccessDashboardRoute(actor, "/dashboard/facility-stats")).toBe(false);
    expect(navigation(true)).toContain("/dashboard/facility-stats");
    expect(getDashboardNavigation(
      { ...actor, role: "admin" }, undefined, {}, undefined, { facilityStats: false },
    ).some((item) => item.id === "facility-stats")).toBe(false);
  });
  it("groups activity sections and articles under one management entry", () => {
    const navigation = getDashboardNavigation({ ...actor, role: "admin" });
    const management = navigation.find((item) => item.href === "/dashboard/activity-articles");
    expect(management?.label).toBe("إدارة الفعاليات والأنشطة");
    expect(management?.children?.map((child) => child.href)).toEqual([
      "/dashboard/activity-sections",
      "/dashboard/activity-articles",
    ]);
    const managerNavigation = getDashboardNavigation({
      ...actor,
      dashboardPermissions: ["activities.manage"],
    });
    expect(managerNavigation).toHaveLength(1);
    expect(managerNavigation[0]?.children).toHaveLength(2);
  });
  it("controls Subject and Alpha index entries independently", () => {
    const permitted = { ...actor, dashboardPermissions: ["library_subject_indexes.manage"] as const };
    const hrefs = (flags: typeof disabledDashboardModuleFlags) =>
      getDashboardNavigation(permitted, flags).flatMap(
        (item) => item.children?.map((child) => child.href) ?? [item.href],
      );

    expect(hrefs({ ...disabledDashboardModuleFlags, librarySubjectIndexes: true, libraryAlphaIndexes: false })).toEqual(["/dashboard/library-subject-indexes"]);
    expect(hrefs({ ...disabledDashboardModuleFlags, librarySubjectIndexes: false, libraryAlphaIndexes: true })).toEqual(["/dashboard/library-alpha-indexes"]);
    expect(hrefs({ ...disabledDashboardModuleFlags, librarySubjectIndexes: true, libraryAlphaIndexes: true })).toEqual(["/dashboard/library-subject-indexes", "/dashboard/library-alpha-indexes"]);
    expect(hrefs({ ...disabledDashboardModuleFlags, librarySubjectIndexes: false, libraryAlphaIndexes: false })).toEqual([]);
    const flags = {
      ...disabledDashboardModuleFlags,
      librarySubjectIndexes: true,
      libraryAlphaIndexes: true,
    };
    const navigation = getDashboardNavigation(permitted, flags);
    expect(navigation).toHaveLength(1);
    expect(navigation[0]?.label).toBe("إدارة الفهارس");
    expect(navigation[0]?.children?.map((item) => item.label)).toEqual([
      "إدارة الفهرس الموضوعي",
      "إدارة الفهرس الألف بائي",
    ]);
    expect(getDashboardNavigation(actor, flags)).toEqual([]);
  });

  it("shows all mapped navigation to admins and filters supervisors", () => {
    const adminRoutes = getDashboardNavigation({
      ...actor,
      role: "admin",
    }).map((item) => item.href);
    expect(adminRoutes).toContain("/dashboard/visuals");
    expect(adminRoutes).toContain("/dashboard/articles");
    expect(adminRoutes).toContain("/dashboard/governance");
    expect(adminRoutes).toContain("/dashboard/programs");
    expect(adminRoutes).not.toContain("/dashboard/books");
    expect(adminRoutes).toContain("/dashboard/feedback");
    expect(adminRoutes).toContain("/dashboard/gallery-media");
    expect(adminRoutes).toContain("/dashboard/reports");
    expect(adminRoutes).toContain("/dashboard/supervisors");
    // The mail item has no built-in address: the shell fills in the site's own
    // webmail link from contact settings and hides it while that is empty.
    expect(adminRoutes).toContain("");
    expect(adminRoutes.join(" ")).not.toContain("albakry");
    expect(getDashboardNavigation(actor)).toHaveLength(0);
    expect(
      getDashboardNavigation({
        ...actor,
        dashboardPermissions: ["dashboard.view"],
      }).map((item) => item.href),
    ).not.toContain("/dashboard/feedback");
    const permittedNavigation = getDashboardNavigation({
      ...actor,
      dashboardPermissions: ["dashboard.view", "sections.manage"],
    });
    expect(permittedNavigation).toHaveLength(1);
    expect(
      getDashboardNavigation({
        ...actor,
        dashboardPermissions: ["articles.manage"],
      }).map((item) => item.href),
    ).toEqual(["/dashboard/articles", "/dashboard/testimonials"]);
    expect(
      getDashboardNavigation({
        ...actor,
        dashboardPermissions: ["settings.manage"],
      }).map((item) => item.href),
    ).toEqual(["/dashboard/facility-stats", "/dashboard/settings"]);
    expect(
      getDashboardNavigation({
        ...actor,
        dashboardPermissions: ["books.manage"],
      }).map((item) => item.href),
    ).toEqual(["/dashboard/governance", "/dashboard/programs"]);
    expect(
      getDashboardNavigation({
        ...actor,
        dashboardPermissions: ["gallery.manage"],
      }).map((item) => item.href),
    ).toEqual(["/dashboard/gallery-media"]);
    expect(
      getDashboardNavigation({
        ...actor,
        dashboardPermissions: ["reports.view"],
      }).map((item) => item.href),
    ).toEqual(["/dashboard/reports"]);
    expect(
      getDashboardNavigation({
        ...actor,
        dashboardPermissions: ["supervisors.manage"],
      }).map((item) => item.href),
    ).toEqual([]);
  });

  it("reveals optional modules only when their deployment flags and permissions allow it", () => {
    const flags = {
      articles: true,
      sections: true,
      governance: true,
      programs: true,
      applications: true,
      feedback: true,
      galleryMedia: true,
      legacyVisuals: true,
      library: true,
      dissertations: true,
      listening: true,
      hadithCards: true,
      scientificFatwas: true,
      scientificVideos: true,
      libraryIndexes: true,
      librarySubjectIndexes: true,
      comments: true,
      tourGuides: true,
    } as const;
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["books.manage"] },
        flags,
      ).map((item) => item.href),
    ).toContain("/dashboard/library");
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["dissertations.manage"] },
        flags,
      ).map((item) => item.href),
    ).toEqual(["/dashboard/dissertations"]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["dissertations.manage"] },
        { ...flags, dissertations: false },
      ),
    ).toEqual([]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["comments.manage"] },
        flags,
      ).map((item) => item.href),
    ).toEqual(["/dashboard/comments"]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["comments.manage"] },
        { ...flags, comments: false },
      ),
    ).toEqual([]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["listening.manage"] },
        flags,
      ).map((item) => item.href),
    ).toEqual(["/dashboard/listening"]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["listening.manage"] },
        flags,
      ).map((item) => item.label),
    ).toEqual([dashboardCopy.modules.listening.navigation]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["hadith_cards.manage"] },
        flags,
      ).map((item) => item.href),
    ).toEqual(["/dashboard/hadith-cards"]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["hadith_cards.manage"] },
        { ...flags, hadithCards: false },
      ),
    ).toEqual([]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["fatwas.manage"] },
        flags,
      ).map((item) => item.href),
    ).toEqual(["/dashboard/scientific-fatwas"]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["fatwas.view"] },
        flags,
      ).map((item) => item.href),
    ).toEqual(["/dashboard/scientific-fatwas/inbox"]);
    expect(
      getDashboardNavigation(
        {
          ...actor,
          dashboardPermissions: ["fatwas.manage", "fatwas.view"],
        },
        flags,
      ).map((item) => item.href),
    ).toEqual(["/dashboard/scientific-fatwas"]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["visuals.manage"] },
        flags,
      ).map((item) => item.href),
    ).toEqual(["/dashboard/visuals", "/dashboard/scientific-videos"]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["library_indexes.manage"] },
        flags,
      ).map((item) => item.href),
    ).toEqual(["/dashboard/library-indexes"]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["library_indexes.manage"] },
        { ...flags, libraryIndexes: false },
      ),
    ).toEqual([]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["library_indexes.manage"] },
        flags,
      ).map((item) => item.href),
    ).not.toContain("/dashboard/library-subject-indexes");
    expect(
      getDashboardNavigation(
        {
          ...actor,
          dashboardPermissions: ["library_subject_indexes.manage"],
        },
        flags,
      ).map((item) => item.href),
    ).toEqual(["/dashboard/library-subject-indexes"]);
    expect(
      getDashboardNavigation(
        {
          ...actor,
          dashboardPermissions: ["library_subject_indexes.manage"],
        },
        { ...flags, librarySubjectIndexes: false },
      ),
    ).toEqual([]);

    const siteFlags = {
      ...flags,
      governance: false,
      programs: false,
      legacyVisuals: false,
    } as const;
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["books.manage"] },
        siteFlags,
      ).map((item) => [item.href, item.label]),
    ).toEqual([
      ["/dashboard/library", dashboardCopy.modules.library.navigation],
    ]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["visuals.manage"] },
        siteFlags,
      ).map((item) => [item.href, item.label]),
    ).toEqual([
      [
        "/dashboard/scientific-videos",
        dashboardCopy.modules.scientificVideos.navigation,
      ],
    ]);
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["dissertations.manage"] },
        siteFlags,
      ).map((item) => item.label),
    ).toEqual([dashboardCopy.modules.dissertations.navigation]);
  });

  it("attaches pending-review notifications only to visible review modules", () => {
    const flags = {
      articles: false,
      sections: false,
      governance: false,
      programs: false,
      applications: false,
      feedback: false,
      galleryMedia: false,
      legacyVisuals: false,
      library: false,
      dissertations: false,
      listening: false,
      hadithCards: false,
      scientificFatwas: false,
      scientificVideos: false,
      libraryIndexes: true,
      librarySubjectIndexes: false,
      comments: true,
      tourGuides: false,
    } as const;
    const navigation = getDashboardNavigation(
      {
        ...actor,
        dashboardPermissions: ["library_indexes.manage", "comments.manage"],
      },
      flags,
      { libraryIndexes: 3, comments: 7 },
    );

    expect(
      navigation.find((item) => item.id === "library-indexes")?.notification,
    ).toEqual({ count: 3, label: "طلبات بانتظار المراجعة" });
    expect(
      navigation.find((item) => item.id === "comments")?.notification,
    ).toEqual({ count: 7, label: "تعليقات بانتظار المراجعة" });
    expect(
      getDashboardNavigation(
        { ...actor, dashboardPermissions: ["comments.manage"] },
        { ...flags, libraryIndexes: false },
        { libraryIndexes: 3, comments: 0 },
      )[0]?.notification,
    ).toBeUndefined();
  });

  it("shows the tour module and puts its new-request counter on the parent and requests child", () => {
    const navigation = getDashboardNavigation(
      { ...actor, dashboardPermissions: ["tour_guides.manage"] },
      {
        articles: false,
        sections: false,
        governance: false,
        programs: false,
        applications: false,
        feedback: false,
        galleryMedia: false,
        legacyVisuals: false,
        library: false,
        dissertations: false,
        listening: false,
        hadithCards: false,
        scientificFatwas: false,
        scientificVideos: false,
        libraryIndexes: false,
        librarySubjectIndexes: false,
        comments: false,
        tourGuides: true,
      },
      { tourRequestsNew: 6 },
    );

    expect(navigation).toHaveLength(1);
    expect(navigation[0]?.href).toBe("/dashboard/tour-guides");
    expect(navigation[0]?.notification).toEqual({
      count: 6,
      label: "طلبات رحلات جديدة",
    });
    expect(
      navigation[0]?.children?.find(
        (child) => child.id === "tour-requests-management",
      )?.notification,
    ).toEqual({ count: 6, label: "طلبات رحلات جديدة" });
  });
});
