import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SupportTableCard } from "./components/support-list-parts";
import { supportRowActions } from "./components/support-row-actions";
import {
  SupportStatusTabs,
  supportStatusTabs,
} from "./components/support-status-tabs";
import {
  SupportTrendPanel,
  summarizeSupportTrend,
  supportTrendLabel,
} from "./components/support-trend-panel";
import {
  supportRequestAllStatuses,
  supportRequestQuerySchema,
  supportRequestStatuses,
  supportRequestStatusLabels,
  supportRequestUpdateSchema,
} from "./support-requests.contracts";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

describe("soft delete status contract", () => {
  it("adds «محذوف» without changing the six workflow statuses (KPI cards)", () => {
    expect(supportRequestStatuses).toHaveLength(6);
    expect(supportRequestStatuses).not.toContain("deleted");
    expect(supportRequestAllStatuses).toContain("deleted");
    expect(supportRequestStatusLabels.deleted).toBe("محذوف");
  });
  it("accepts deleted in list filters and updates, and still requires a rejection reason", () => {
    expect(
      supportRequestQuerySchema.safeParse({ status: "deleted" }).success,
    ).toBe(true);
    expect(
      supportRequestUpdateSchema.safeParse({ status: "deleted" }).success,
    ).toBe(true);
    expect(
      supportRequestUpdateSchema.safeParse({ status: "rejected" }).success,
    ).toBe(false);
    expect(
      supportRequestUpdateSchema.safeParse({
        status: "rejected",
        rejection_reason: "سبب",
      }).success,
    ).toBe(true);
    expect(
      supportRequestUpdateSchema.safeParse({ status: "removed" }).success,
    ).toBe(false);
  });
  it("never sends an HTTP DELETE for the row «حذف» action (status change only)", () => {
    const actions = read("./components/support-row-actions.tsx");
    const client = read("./support-requests.client.ts");
    expect(actions).not.toMatch(/method:\s*"DELETE"/);
    expect(client).not.toMatch(/method:\s*"DELETE"/);
    expect(actions).toContain('target: "deleted"');
    expect(actions).toContain("هذا ليس حذفًا نهائيًا");
  });
});

describe("row actions per status", () => {
  const ids = (status: Parameters<typeof supportRowActions>[0]) =>
    supportRowActions(status).map((action) => action.id);
  it("offers accept/reject only while a request is still open", () => {
    for (const status of [
      "pending",
      "waiting_for_documents",
      "documents_review",
    ] as const)
      expect(ids(status)).toEqual(["accept", "reject", "archive", "delete"]);
    expect(ids("completed")).toEqual(["archive", "delete"]);
    expect(ids("rejected")).toEqual(["archive", "delete"]);
  });
  it("does not archive an archived request and only restores a deleted one", () => {
    expect(ids("archived")).toEqual(["unarchive", "delete"]);
    expect(ids("deleted")).toEqual(["restore"]);
    expect(supportRowActions("deleted")[0]?.target).toBe("archived");
  });
  it("maps every action to a real status", () => {
    for (const status of supportRequestAllStatuses)
      for (const action of supportRowActions(status))
        expect(supportRequestAllStatuses).toContain(action.target);
  });
});

describe("status tabs", () => {
  it("renders the requested quick tabs with counts and one selected tab", () => {
    expect(supportStatusTabs.map((tab) => tab.label)).toEqual([
      "الكل",
      "الجديد",
      "الأرشيف",
      "المرفوض",
      "المحذوف",
    ]);
    const html = renderToStaticMarkup(
      <SupportStatusTabs
        value="archived"
        controls="region"
        total={90}
        counts={{ pending: 30, archived: 24, rejected: 6, deleted: 2 }}
        onChange={() => {}}
      />,
    );
    expect(html).toContain('role="tablist"');
    expect(html.match(/role="tab"/g)).toHaveLength(5);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-selected="true"[^>]*>.*الأرشيف/);
    expect(html).toContain('aria-controls="region"');
    for (const count of ["90", "30", "24", "6", "2"])
      expect(html).toContain(`>${count}<`);
  });
  it("works without statistics and explains a status chosen from the select", () => {
    const html = renderToStaticMarkup(
      <SupportStatusTabs value="completed" controls="r" onChange={() => {}} />,
    );
    expect(html).not.toMatch(/<b[ >]/);
    expect(html).toContain("مكتمل");
    expect(html).toContain("عرض الكل");
    expect(html).not.toContain('aria-selected="true"');
  });
  it("places the tabs above the table inside a tab panel", () => {
    const html = renderToStaticMarkup(
      <SupportTableCard
        title="t"
        description="d"
        total={1}
        toolbar={<nav>TABS</nav>}
        regionId="rg"
      >
        <table />
      </SupportTableCard>,
    );
    expect(html.indexOf("TABS")).toBeLessThan(html.indexOf("<table"));
    expect(html).toContain('id="rg" role="tabpanel"');
  });
});

describe("analytics trend panel", () => {
  const points = [
    { date: "2026-08", count: 4 },
    { date: "2026-09", count: 10 },
    { date: "2026-10", count: 5 },
  ];
  it("summarizes total, peak, last-period change and average", () => {
    const summary = summarizeSupportTrend(points);
    expect(summary.total).toBe(19);
    expect(summary.peak?.date).toBe("2026-09");
    expect(summary.change).toBe(-50);
    expect(summary.average).toBeCloseTo(19 / 3);
    expect(summarizeSupportTrend([]).peak).toBeNull();
    expect(
      summarizeSupportTrend([{ date: "2026-01", count: 3 }]).change,
    ).toBeNull();
  });
  it("labels months and days in Arabic and survives malformed keys", () => {
    expect(supportTrendLabel("2026-09", "month").full).toContain("2026");
    expect(supportTrendLabel("2026-09-03", "day").full).toContain("3");
    expect(supportTrendLabel("bad", "month").full).toBe("bad");
  });
  it("renders a bounded chart, insights and an accessible data table", () => {
    const html = renderToStaticMarkup(
      <SupportTrendPanel
        heading="طلبات الأفراد"
        points={points}
        interval="month"
        undated={2}
      />,
    );
    expect(html).toContain("اتجاه الطلبات");
    expect(html).toContain("شهريًا");
    expect(html).toContain('role="img"');
    expect(html.match(/<li /g)).toHaveLength(3);
    expect(html).toContain("block-size:100%"); // the peak bar
    expect(html).toContain("عرض البيانات كجدول");
    expect(html).toContain('class="ui-responsive-table"');
    expect(html).toContain('data-label="الفترة"');
    expect(html).toContain("طلب بلا تاريخ");
  });
  it("shows a clear empty state instead of an empty chart", () => {
    const html = renderToStaticMarkup(
      <SupportTrendPanel
        heading="طلبات المؤسسات"
        points={[]}
        interval="day"
        undated={0}
      />,
    );
    expect(html).toContain("لا توجد طلبات مؤرخة");
    expect(html).not.toContain('role="img"');
    expect(html).toContain("يوميًا");
  });
});

describe("both pages share the v5 building blocks", () => {
  for (const [name, path] of [
    ["individual", "./components/support-requests-list.tsx"],
    ["institutional", "./components/institutional-support-requests-list.tsx"],
  ] as const) {
    it(`${name} uses stats, tabs, row actions and toast in the agreed order`, () => {
      const source = read(path);
      for (const part of [
        "useSupportStats",
        "SupportStorageTabs",
        "SupportRowActions",
        "SupportToast",
      ])
        expect(source).toContain(part);
      const order = [
        "<SupportInsights",
        "<SupportFilterPanel",
        "<SupportStorageTabs",
        "<table",
      ];
      const positions = order.map((part) => source.indexOf(part));
      expect(positions.every((value) => value > 0)).toBe(true);
      expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    });
  }
});

describe("in-progress period", () => {
  it("derives the current period and avoids comparing a partial period", async () => {
    const { currentSupportPeriod } =
      await import("./components/support-trend-panel");
    expect(
      currentSupportPeriod("month", new Date("2026-11-30T21:30:00Z")),
    ).toBe("2026-12");
    expect(currentSupportPeriod("day", new Date("2026-11-10T08:00:00Z"))).toBe(
      "2026-11-10",
    );
    const html = renderToStaticMarkup(
      <SupportTrendPanel
        heading="طلبات الأفراد"
        points={[
          { date: "2020-01", count: 9 },
          { date: currentSupportPeriod("month"), count: 1 },
        ]}
        interval="month"
        undated={0}
      />,
    );
    expect(html).toContain("الشهر الحالي حتى الآن");
    expect(html).toContain("فترة جارية لم تكتمل بعد");
    expect(html).not.toContain("عن السابق");
  });
});

describe("deployments without soft delete (e.g. Tourist Mecca) keep their workflow", () => {
  it("offers no «حذف»/«استعادة» actions when soft delete is off", () => {
    expect(supportRowActions("pending", false).map((a) => a.id)).toEqual([
      "accept",
      "reject",
      "archive",
    ]);
    expect(supportRowActions("archived", false)).toEqual([]);
    expect(supportRowActions("deleted", false)).toEqual([]);
  });
  it("hides the «المحذوف» tab when soft delete is off", () => {
    const html = renderToStaticMarkup(
      <SupportStatusTabs
        value=""
        controls="r"
        showDeleted={false}
        onChange={() => {}}
      />,
    );
    expect(html.match(/role="tab"/g)).toHaveLength(4);
    expect(html).not.toContain("المحذوف");
  });
  it("both list pages enable soft delete only with the Bin Qasim support flag", () => {
    for (const path of [
      "./components/support-requests-list.tsx",
      "./components/institutional-support-requests-list.tsx",
    ]) {
      const source = read(path);
      expect(source).toContain("softDelete={storageEnabled}");
      expect(source).toContain("enabled={storageEnabled}");
    }
  });
});
