import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { supportRequestQuerySchema } from "./support-requests.contracts";
import { proxySupportReport } from "./support-report-proxy";
import { SupportPdfLink } from "./components/support-pdf-link";
import { SupportDateRange } from "./components/support-date-range";

describe("support reports", () => {
  it("accepts open or closed periods and rejects impossible and reversed dates", () => {
    expect(
      supportRequestQuerySchema.safeParse({ date_to: "2026-10-28" }).success,
    ).toBe(true);
    expect(
      supportRequestQuerySchema.safeParse({
        date_from: "2026-10-28",
        date_to: "2026-10-28",
        status: "pending",
        search: "اسم",
      }).success,
    ).toBe(true);
    for (const query of [
      { date_from: "2026-02-30" },
      { date_from: "2026-10-29", date_to: "2026-10-28" },
    ])
      expect(supportRequestQuerySchema.safeParse(query).success).toBe(false);
  });
  it("offers calendar dates, clear and apply actions with local timezone label", () => {
    const html = renderToStaticMarkup(
      <SupportDateRange from="2026-10-28" to="2026-10-29" onApply={() => {}} />,
    );
    expect(html.match(/type="date"/g)).toHaveLength(2);
    expect(html).toContain("مسح الفترة");
    expect(html).toContain("الفترة الزمنية");
    expect(html).toContain('max="2026-10-29"');
    expect(html).toContain('min="2026-10-28"');
  });
  it("blocks unauthenticated, invalid and unsafe reports before contacting backend", async () => {
    const fetcher = vi.fn();
    const deps = { backendApiUrl: "https://backend.test/api", fetch: fetcher };
    expect(
      (
        await proxySupportReport(
          new Request("https://admin.test/report"),
          ["stats"],
          undefined,
          deps,
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await proxySupportReport(
          new Request("https://admin.test/report"),
          ["..", "users"],
          "synthetic",
          deps,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await proxySupportReport(
          new Request("https://admin.test/report?date_from=bad"),
          ["stats"],
          "synthetic",
          deps,
        )
      ).status,
    ).toBe(422);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("forwards exact filters without pagination and streams private PDFs", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response("%PDF-synthetic", {
        headers: { "content-type": "application/pdf" },
      }),
    );
    const result = await proxySupportReport(
      new Request(
        "https://admin.test/report?date_from=2026-10-28&date_to=2026-10-29&status=pending&search=needle&page=5&per_page=20",
      ),
      ["institutional", "export"],
      "synthetic",
      { backendApiUrl: "https://backend.test/api", fetch: fetcher },
    );
    const url = new URL(String(fetcher.mock.calls[0]![0]));
    expect(url.pathname).toBe(
      "/api/admin/support-reports/institutional/export",
    );
    expect(url.searchParams.get("search")).toBe("needle");
    expect(url.searchParams.get("status")).toBe("pending");
    expect(url.searchParams.get("date_from")).toBe("2026-10-28");
    expect(url.searchParams.get("date_to")).toBe("2026-10-29");
    expect(url.searchParams.has("page")).toBe(false);
    expect(fetcher.mock.calls[0]![1].headers.authorization).toBe(
      "Bearer synthetic",
    );
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(result.headers.get("vary")).toBe("Cookie");
    expect(await result.text()).toBe("%PDF-synthetic");
  });
  it("preserves permissions and never follows upstream redirects", async () => {
    for (const status of [401, 403, 404, 422, 302]) {
      const fetcher = vi.fn().mockResolvedValue(new Response(null, { status }));
      const result = await proxySupportReport(
        new Request("https://admin.test/report"),
        ["individual", "1", "pdf"],
        "synthetic",
        { backendApiUrl: "https://backend.test/api", fetch: fetcher },
      );
      expect(result.status).toBe(status === 302 ? 502 : status);
      expect(fetcher.mock.calls[0]![1].redirect).toBe("manual");
    }
  });
  it("exposes distinct summary, complete and single report actions", () => {
    const summary = renderToStaticMarkup(<SupportPdfLink kind="individual" />);
    const detailed = renderToStaticMarkup(
      <SupportPdfLink kind="institutional" format="detailed" />,
    );
    const single = renderToStaticMarkup(
      <SupportPdfLink kind="individual" id="12" />,
    );
    expect(summary).toContain("PDF مختصر لجميع النتائج");
    expect(detailed).toContain("PDF تفصيلي لجميع النتائج");
    expect(single).toContain("PDF لهذا الطلب");
  });
  it("forwards detailed mode with the same filters and rejects unsupported formats", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(
        new Response("%PDF-synthetic", {
          headers: { "content-type": "application/pdf" },
        }),
      );
    const deps = { backendApiUrl: "https://backend.test/api", fetch: fetcher };
    const response = await proxySupportReport(
      new Request(
        "https://admin.test/report?format=detailed&status=completed&search=needle&page=8&per_page=1",
      ),
      ["individual", "export"],
      "synthetic",
      deps,
    );
    expect(response.status).toBe(200);
    const target = new URL(String(fetcher.mock.calls[0]![0]));
    expect(target.searchParams.get("format")).toBe("detailed");
    expect(target.searchParams.get("status")).toBe("completed");
    expect(target.searchParams.has("page")).toBe(false);
    const invalid = await proxySupportReport(
      new Request("https://admin.test/report?format=unknown"),
      ["individual", "export"],
      "synthetic",
      deps,
    );
    expect(invalid.status).toBe(422);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
