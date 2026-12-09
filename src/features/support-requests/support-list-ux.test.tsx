import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { getDashboardBreadcrumbs } from "@/shared/components/layout/dashboard-breadcrumbs";
import { SupportDateRange } from "./components/support-date-range";
import {
  formatSupportCount,
  SupportFilterPanel,
  SupportKpiGrid,
  SupportListShell,
  SupportPagination,
  SupportSearchField,
  SupportStatusField,
  SupportTableCard,
} from "./components/support-list-parts";
import { buildSupportReportUrl } from "./components/support-pdf-link";
import {
  supportRequestStatuses,
  supportRequestStatusLabels,
} from "./support-requests.contracts";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

describe("support KPI cards", () => {
  const counts = {
    pending: 10,
    waiting_for_documents: 4,
    documents_review: 6,
    completed: 8,
    rejected: 2,
    archived: 4,
  };
  it("renders one card per existing status, with its real label and count", () => {
    const html = renderToStaticMarkup(
      <SupportKpiGrid heading="طلبات الأفراد" total={34} byStatus={counts} />,
    );
    for (const status of supportRequestStatuses) {
      expect(html).toContain(`>${supportRequestStatusLabels[status]}<`);
      expect(html).toContain(
        `>${formatSupportCount(counts[status as keyof typeof counts])}<`,
      );
    }
    expect(html.match(/<li /g)).toHaveLength(supportRequestStatuses.length);
    expect(html).toContain(`>${formatSupportCount(34)}<`);
    expect(html).toContain('aria-label="إحصائيات طلبات الأفراد"');
  });
  it("derives every number from its input (nothing hard-coded) and survives empty data", () => {
    const empty = renderToStaticMarkup(
      <SupportKpiGrid heading="طلبات المؤسسات" total={0} byStatus={{}} />,
    );
    expect(empty).toContain(`>${formatSupportCount(0)}<`);
    expect(empty).not.toContain(formatSupportCount(34));
    expect(empty).not.toContain("NaN");
    expect(empty).toContain("inline-size:0%");
    const other = renderToStaticMarkup(
      <SupportKpiGrid
        heading="طلبات المؤسسات"
        total={7}
        byStatus={{ pending: 7, unknown_future_status: 99 }}
      />,
    );
    expect(other).toContain(`>${formatSupportCount(7)}<`);
    expect(other).not.toContain(formatSupportCount(99));
    expect(other).toContain("inline-size:100%");
  });
});

describe("support filter panel", () => {
  const panel = (props = {}) =>
    renderToStaticMarkup(
      <SupportFilterPanel
        search={
          <SupportSearchField
            label="ابحث"
            value="x"
            placeholder="p"
            onChange={() => {}}
            onClear={() => {}}
          />
        }
        status={<SupportStatusField label="حالة الطلب">S</SupportStatusField>}
        period={<i>PERIOD</i>}
        exports={<b>EXPORTS</b>}
        onClearAll={() => {}}
        {...props}
      />,
    );
  it("orders search, status, period and exports and keeps clear-all inside the action group", () => {
    const html = panel();
    expect(html.indexOf("ابحث")).toBeLessThan(html.indexOf("حالة الطلب"));
    expect(html.indexOf("حالة الطلب")).toBeLessThan(html.indexOf("PERIOD"));
    expect(html.indexOf("PERIOD")).toBeLessThan(html.indexOf("EXPORTS"));
    expect(html).toContain('aria-label="تصدير تقارير الطلبات"');
    expect(html).toContain("مسح الفلاتر");
    expect(html).toContain("مسح البحث"); // clear (×) when there is text
    expect(html).not.toContain("<form");
  });
  it("disables clear-all without active filters and enables it with them", () => {
    expect(panel({ canClearAll: false })).toMatch(/<button[^>]*disabled[^>]*>\s*مسح الفلاتر/);
    expect(panel({ canClearAll: true })).not.toMatch(/<button[^>]*disabled[^>]*>\s*مسح الفلاتر/);
  });
  it("uses a real form only when the page submits explicitly (institutional)", () => {
    expect(panel({ onSubmit: () => {}, submit: <button type="submit">بحث</button> })).toContain("<form");
  });
  it("omits the period/exports row when the reports feature is off", () => {
    const html = panel({ period: undefined, exports: undefined, onClearAll: undefined });
    expect(html).not.toContain("PERIOD");
    expect(html).not.toContain("مسح الفلاتر");
  });
});

describe("support date range toolbar variant", () => {
  it("keeps the same fields, labels, limits and actions as the original", () => {
    const html = renderToStaticMarkup(
      <SupportDateRange variant="toolbar" from="2026-10-28" to="2026-10-29" onApply={() => {}} />,
    );
    expect(html.match(/type="date"/g)).toHaveLength(2);
    expect(html).toContain('aria-label="من تاريخ"');
    expect(html).toContain('aria-label="إلى تاريخ"');
    expect(html).toContain("تطبيق الفترة");
    expect(html).toContain("مسح الفترة");
    expect(html).toContain("الفترة الزمنية");
    expect(html).toContain('max="2026-10-29"');
    expect(html).toContain('min="2026-10-28"');
  });
  it("still renders the original fieldset by default (dashboard home is unaffected)", () => {
    const html = renderToStaticMarkup(<SupportDateRange onApply={() => {}} />);
    expect(html).toContain("<fieldset");
    expect(html).toContain("<legend>الفترة الزمنية</legend>");
  });
});

describe("support pagination", () => {
  const render = (over = {}) =>
    renderToStaticMarkup(
      <SupportPagination
        currentPage={2}
        lastPage={5}
        perPage={20}
        onPerPageChange={() => {}}
        onPrevious={() => {}}
        onNext={() => {}}
        {...over}
      />,
    );
  it("offers 20/50/100 per page and a readable page status", () => {
    const html = render();
    for (const n of ["20", "50", "100"]) expect(html).toContain(`<option value="${n}"`);
    expect(html).toContain(`صفحة ${formatSupportCount(2)} من ${formatSupportCount(5)}`);
    expect(html).toContain('aria-label="عدد الطلبات لكل صفحة"');
  });
  it("disables the first page's previous and the last page's next, and both while busy", () => {
    expect(render({ currentPage: 1 })).toMatch(/disabled[^>]*>[^<]*(<[^>]+>)*\s*السابق/);
    expect(render({ currentPage: 5 })).toMatch(/disabled[^>]*>[^<]*(<[^>]+>)*\s*التالي/);
    const busy = render({ busy: true });
    expect(busy.match(/disabled/g)?.length).toBeGreaterThanOrEqual(2);
    expect(render().match(/disabled/g)).toBeNull();
  });
});

describe("support table card and shell", () => {
  it("shows a clear title and the total returned by the API", () => {
    const html = renderToStaticMarkup(
      <SupportTableCard title="طلبات دعم الأفراد" description="d" total={34} eyebrow="سجل الطلبات">
        <table />
      </SupportTableCard>,
    );
    expect(html).toContain("طلبات دعم الأفراد");
    expect(html).toContain(`${formatSupportCount(34)} طلب`);
  });
  it("renders the page header per request type", () => {
    const html = renderToStaticMarkup(
      <SupportListShell eyebrow="الدعم المؤسسي" title="إدارة دعم المؤسسات" description="وصف">
        <p>body</p>
      </SupportListShell>,
    );
    expect(html).toContain("إدارة دعم المؤسسات");
    expect(html).toContain('dir="rtl"');
  });
});

describe("PDF report wiring (URL building, mocked — no request is sent)", () => {
  const query = { search: "اسم", status: "pending", date_from: "2026-10-01", date_to: "2026-10-31" } as const;
  it("targets the endpoint of each request type and forwards the active filters", () => {
    const individual = buildSupportReportUrl("individual", query, { format: "summary" });
    const institutional = buildSupportReportUrl("institutional", query, { format: "detailed" });
    expect(individual.startsWith("/api/support-reports/individual/export?")).toBe(true);
    expect(institutional.startsWith("/api/support-reports/institutional/export?")).toBe(true);
    for (const url of [individual, institutional]) {
      const params = new URL(url, "https://x.test").searchParams;
      expect(params.get("search")).toBe("اسم");
      expect(params.get("status")).toBe("pending");
      expect(params.get("date_from")).toBe("2026-10-01");
      expect(params.get("date_to")).toBe("2026-10-31");
    }
    expect(new URL(individual, "https://x.test").searchParams.get("format")).toBe("summary");
    expect(new URL(institutional, "https://x.test").searchParams.get("format")).toBe("detailed");
  });
  it("defaults to the summary report, drops empty filters, and uses the per-request route for one request", () => {
    expect(buildSupportReportUrl("individual")).toBe("/api/support-reports/individual/export?format=summary");
    expect(buildSupportReportUrl("institutional", { status: undefined }, {})).toBe("/api/support-reports/institutional/export?format=summary");
    expect(buildSupportReportUrl("individual", query, { id: "12" })).toMatch(/^\/api\/support-reports\/individual\/12\/pdf\?/);
    expect(buildSupportReportUrl("individual", query, { id: "12" })).not.toContain("format=");
  });
});

describe("breadcrumbs for the two list pages", () => {
  it("names the request type instead of 'details' and keeps a link back to the list on detail pages", () => {
    expect(getDashboardBreadcrumbs("/dashboard/support-requests/individual")).toEqual([
      { label: "إدارة طلبات الدعم", href: "/dashboard/support-requests" },
      { label: "إدارة دعم الأفراد" },
    ]);
    expect(getDashboardBreadcrumbs("/dashboard/support-requests/institutional")).toEqual([
      { label: "إدارة طلبات الدعم", href: "/dashboard/support-requests" },
      { label: "إدارة دعم المؤسسات" },
    ]);
    expect(getDashboardBreadcrumbs("/dashboard/support-requests/institutional/9")).toEqual([
      { label: "إدارة طلبات الدعم", href: "/dashboard/support-requests" },
      { label: "إدارة دعم المؤسسات", href: "/dashboard/support-requests/institutional" },
      { label: "تفاصيل طلب المؤسسة" },
    ]);
    expect(getDashboardBreadcrumbs("/dashboard/support-requests/individual/3").at(-1)).toEqual({ label: "تفاصيل طلب الأفراد" });
  });
  it("does not change other modules or the module root", () => {
    expect(getDashboardBreadcrumbs("/dashboard/support-requests")).toEqual([{ label: "إدارة طلبات الدعم" }]);
    expect(getDashboardBreadcrumbs("/dashboard/supervisors/5")).toEqual(getDashboardBreadcrumbs("/dashboard/supervisors/5"));
    expect(getDashboardBreadcrumbs("/dashboard/supervisors/5").at(-1)?.label).not.toContain("طلب");
  });
});

describe("the two pages keep their own contracts (source guard)", () => {
  const individual = read("./components/support-requests-list.tsx");
  const institutional = read("./components/institutional-support-requests-list.tsx");
  it("individual page keeps the individual API, PDF routes, detail path and search model", () => {
    expect(individual).toContain("listSupportRequests");
    expect(individual).not.toContain("listInstitutionalSupportRequests");
    expect(individual).toContain('kind="individual"');
    expect(individual).not.toContain('kind="institutional"');
    expect(individual).toContain("detailBasePath");
    expect(individual).toContain("window.setTimeout"); // debounced live search
    expect(individual).not.toContain("onSubmit");
  });
  it("institutional page keeps the institutional API, PDF routes, fixed detail path and explicit search", () => {
    expect(institutional).toContain("listInstitutionalSupportRequests");
    expect(institutional).not.toMatch(/\blistSupportRequests\b/);
    expect(institutional).toContain('kind="institutional"');
    expect(institutional).not.toContain('kind="individual"');
    expect(institutional).toContain("/dashboard/support-requests/institutional/${item.id}");
    expect(institutional).toContain("onSubmit");
    expect(institutional).toContain("item.project_name");
    expect(individual).toContain("item.support_type");
  });
  it("both pages are built from the same shared parts", () => {
    for (const source of [individual, institutional]) {
      for (const part of ["SupportListShell", "SupportFilterPanel", "SupportTableCard", "SupportPagination", "SupportInsights"])
        expect(source).toContain(part);
      expect(source).toContain("ui-responsive-table-wrap");
      expect(source).toContain("ui-responsive-table");
    }
  });
});
