import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  SupportDashboardOverview,
  supportOverviewHref,
  supportTrendSeries,
} from "./components/support-dashboard-overview";
import type { SupportStats } from "./components/support-insights";
import { SupportStatusTabs } from "./components/support-status-tabs";

const fixture: SupportStats = {
  individual: {
    total: 7,
    by_status: { pending: 4, completed: 2, archived: 1 },
    undated: 1,
    trend: [
      { date: "2026-01", count: 2 },
      { date: "2026-03", count: 4 },
    ],
  },
  institutional: {
    total: 3,
    by_status: { documents_review: 3 },
    undated: 0,
    trend: [{ date: "2026-03", count: 3 }],
  },
  interval: "month",
  timezone: "Etc/GMT-3",
};

describe("Bin Qasim support dashboard", () => {
  it("renders independent whole-card navigation with exact Backend totals and both real charts", () => {
    const before = JSON.stringify(fixture);
    const html = renderToStaticMarkup(
      <SupportDashboardOverview
        data={fixture}
        query={{ date_from: "2026-01-01", date_to: "2026-03-31" }}
      />,
    );
    expect(html).toContain(
      'href="/dashboard/support-requests/individual?date_from=2026-01-01&amp;date_to=2026-03-31"',
    );
    expect(html).toContain(
      'href="/dashboard/support-requests/institutional?date_from=2026-01-01&amp;date_to=2026-03-31"',
    );
    expect(html).toContain("إجمالي طلبات الأفراد: 7");
    expect(html).toContain("إجمالي طلبات المؤسسات: 3");
    expect(html.match(/role="img"/g)).toHaveLength(2);
    expect(html).toContain("توزيع حالات الأفراد");
    expect(html).toContain("توزيع حالات المؤسسات");
    expect(html.replace(/<!--.*?-->/g, "")).toContain("2026-02: 0 طلب");
    expect(html).toContain("عرض بيانات الرسم في جدول");
    expect(html).toContain("طلب بلا تاريخ");
    expect(html).not.toContain("NaN");
    expect(JSON.stringify(fixture)).toBe(before);
  });
  it("preserves active filters in the correct destination and drops pagination", () => {
    const href = supportOverviewHref("institutional", {
      search: "اسم & word",
      status: "completed",
      page: 8,
      per_page: 1,
    });
    const url = new URL(href, "https://admin.test");
    expect(url.pathname).toBe("/dashboard/support-requests/institutional");
    expect(url.searchParams.get("search")).toBe("اسم & word");
    expect(url.searchParams.get("status")).toBe("completed");
    expect(url.searchParams.has("page")).toBe(false);
    expect(supportOverviewHref("individual", {})).toBe(
      "/dashboard/support-requests/individual",
    );
  });
  it("plots missing periods as zero without moving undated records into the graph", () => {
    expect(
      supportTrendSeries(
        [
          { date: "2026-03", count: 4 },
          { date: "2026-01", count: 2 },
        ],
        "month",
      ),
    ).toEqual([
      { date: "2026-01", count: 2 },
      { date: "2026-02", count: 0 },
      { date: "2026-03", count: 4 },
    ]);
    expect(
      supportTrendSeries(
        [
          { date: "2026-10-28", count: 1 },
          { date: "2026-10-30", count: 3 },
        ],
        "day",
      ),
    ).toEqual([
      { date: "2026-10-28", count: 1 },
      { date: "2026-10-29", count: 0 },
      { date: "2026-10-30", count: 3 },
    ]);
    expect(
      supportTrendSeries(
        [
          { date: "2025-12", count: 2 },
          { date: "2026-02", count: 1 },
        ],
        "month",
      )[1],
    ).toEqual({ date: "2026-01", count: 0 });
  });
  it("handles empty and single-period data without fabricated counts or invalid chart geometry", () => {
    const empty = { total: 0, by_status: {}, undated: 0, trend: [] };
    const html = renderToStaticMarkup(
      <SupportDashboardOverview
        data={{ ...fixture, individual: empty, institutional: empty }}
        query={{}}
      />,
    );
    expect(html.match(/لا توجد طلبات مؤرخة/g)).toHaveLength(2);
    expect(html).not.toContain("NaN");
    expect(supportTrendSeries([], "day")).toEqual([]);
    expect(
      supportTrendSeries([{ date: "2026-10", count: 3 }], "month"),
    ).toEqual([{ date: "2026-10", count: 3 }]);
  });
});

describe.each([
  ["individual", "الأفراد"],
  ["institutional", "المؤسسات"],
] as const)("RG-DATA-01: %s distribution", (kind, label) => {
  function renderSummary(summary: SupportStats[typeof kind]) {
    return renderToStaticMarkup(
      <SupportDashboardOverview
        data={{ ...fixture, [kind]: summary }}
        query={{}}
      />,
    );
  }

  function distribution(html: string) {
    return (
      html.match(
        new RegExp(`<dl[^>]*aria-label="توزيع حالات ${label}"[^>]*>(.*?)</dl>`),
      )?.[1] ?? ""
    );
  }

  it.each([
    {
      name: "one new plus one deleted",
      total: 1,
      by_status: { pending: 1, deleted: 1 },
      shares: [100],
    },
    {
      name: "multiple active statuses plus deleted",
      total: 4,
      by_status: { pending: 2, completed: 1, rejected: 1, deleted: 9 },
      shares: [50, 25, 25],
    },
  ])(
    "bases percentages on active records: $name",
    ({ total, by_status, shares }) => {
      const html = renderSummary({ total, by_status, undated: 0, trend: [] });
      expect(html).toContain(`إجمالي طلبات ${label}: ${total}`);
      const chart = distribution(html);
      expect(chart).not.toBe("");
      const percentages = [...chart.matchAll(/style="width:([\d.]+)%"/g)].map(
        (match) => Number(match[1]),
      );
      expect(percentages.reduce((sum, value) => sum + value, 0)).toBe(100);
      expect(percentages.filter((value) => value > 0)).toEqual(shares);
      expect(chart).not.toContain("<dt>محذوف</dt>");
    },
  );

  it.each([
    { name: "only deleted requests", by_status: { deleted: 5 } },
    { name: "empty data", by_status: {} },
  ])("renders an empty ordinary chart for $name", ({ by_status }) => {
    const html = renderSummary({ total: 0, by_status, undated: 0, trend: [] });
    expect(html).toContain(`إجمالي طلبات ${label}: 0`);
    expect(distribution(html)).toBe("");
    expect(html).toContain("لا توجد طلبات في الفترة المحددة.");
    expect(html).not.toMatch(/NaN|Infinity/);
  });

  it("preserves the deleted-tab counter and the original statistics", () => {
    const summary = {
      total: 1,
      by_status: { pending: 1, deleted: 5 },
      undated: 0,
      trend: [],
    };
    const before = JSON.stringify(summary);
    renderSummary(summary);
    const tabs = renderToStaticMarkup(
      <SupportStatusTabs
        value="deleted"
        counts={summary.by_status}
        total={summary.total}
        controls="requests-table"
        onChange={() => {}}
      />,
    );
    expect(tabs).toContain('<span>المحذوف</span><b aria-label="5 طلب">5</b>');
    expect(tabs).toContain('<span>الكل</span><b aria-label="1 طلب">1</b>');
    expect(summary.by_status.deleted).toBe(5);
    expect(JSON.stringify(summary)).toBe(before);
  });
});
