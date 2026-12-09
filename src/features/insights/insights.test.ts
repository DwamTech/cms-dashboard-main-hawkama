import { describe, expect, it, vi } from "vitest";

import { insightsSchema } from "./insights.contracts";
import { proxyInsights } from "./insights-proxy";
import { resolveTimezone } from "@/shared/lib/local-time";
import { localToday, normalizeQuery, resolvePreset } from "./period";

describe("report periods", () => {
  it("resolves presets inclusively in Riyadh days", () => {
    expect(resolvePreset("7d", "2026-11-12")).toEqual({
      from: "2026-11-06",
      to: "2026-11-12",
    });
    expect(resolvePreset("30d", "2026-03-01")).toEqual({
      from: "2026-01-31",
      to: "2026-03-01",
    });
    expect(resolvePreset("month", "2026-11-12")).toEqual({
      from: "2026-11-01",
      to: "2026-11-12",
    });
    expect(resolvePreset("quarter", "2026-11-12")).toEqual({
      from: "2026-10-01",
      to: "2026-11-12",
    });
    expect(resolvePreset("year", "2026-11-12")).toEqual({
      from: "2026-01-01",
      to: "2026-11-12",
    });
    expect(resolvePreset("12m", "2026-11-12")).toEqual({
      from: "2025-11-13",
      to: "2026-11-12",
    });
    expect(resolvePreset("last_year", "2026-11-12")).toEqual({
      from: "2025-01-01",
      to: "2025-12-31",
    });
  });

  it("uses the local date from the env country, not UTC", () => {
    // 22:30 UTC on Nov 12 is already Nov 13 in Riyadh (UTC+3), still Nov 12 in Cairo (UTC+2).
    const at = new Date("2026-11-12T22:30:00Z");
    expect(localToday(at, resolveTimezone("SA", undefined))).toBe("2026-11-13");
    expect(localToday(at, resolveTimezone("eg", ""))).toBe("2026-11-13");
    expect(
      localToday(
        new Date("2026-11-12T21:30:00Z"),
        resolveTimezone("EG", undefined),
      ),
    ).toBe("2026-11-12");
    expect(resolveTimezone("SA", "Asia/Dubai")).toBe("Asia/Dubai");
    expect(resolveTimezone("SA", "Mars/Base")).toBe("Asia/Riyadh");
    expect(resolveTimezone("ZZ", undefined)).toBe("Asia/Riyadh");
    expect(resolveTimezone(undefined, undefined)).toBe("Asia/Riyadh");
  });

  it("falls back to the last 30 days for broken queries", () => {
    const fallback = {
      preset: "30d",
      from: "2026-10-14",
      to: "2026-11-12",
      compare: true,
    };
    expect(normalizeQuery({}, "2026-11-12")).toEqual(fallback);
    expect(normalizeQuery({ preset: "nope" }, "2026-11-12")).toEqual(fallback);
    expect(
      normalizeQuery(
        { preset: "custom", from: "2026-11-10", to: "2026-11-01" },
        "2026-11-12",
      ),
    ).toEqual(fallback);
    expect(
      normalizeQuery(
        { preset: "custom", from: "x", to: "2026-11-01" },
        "2026-11-12",
      ),
    ).toEqual(fallback);
  });

  it("keeps a valid custom range and the compare switch", () => {
    expect(
      normalizeQuery(
        {
          preset: "custom",
          from: "2026-01-01",
          to: "2026-03-31",
          compare: "0",
        },
        "2026-11-12",
      ),
    ).toEqual({
      preset: "custom",
      from: "2026-01-01",
      to: "2026-03-31",
      compare: false,
    });
    expect(
      normalizeQuery({ preset: ["year", "7d"] }, "2026-11-12").preset,
    ).toBe("year");
  });
});

describe("insights proxy", () => {
  const deps = (response: Response = Response.json({ data: [] })) => {
    const fetchMock = vi.fn(async () => response);
    return {
      fetchMock,
      deps: {
        backendApiUrl: "http://backend.test/api",
        fetch: fetchMock as unknown as typeof fetch,
      },
    };
  };
  const req = (
    method: string,
    url = "http://admin.test/api/insights/x",
    body?: string,
  ) => new Request(url, { method, ...(body ? { body } : {}) });

  it("requires a session", async () => {
    const { deps: d } = deps();
    expect(
      (await proxyInsights(req("GET"), ["pdf"], undefined, d)).status,
    ).toBe(401);
  });

  it("only passes allowlisted routes and methods", async () => {
    const { deps: d, fetchMock } = deps();
    for (const [method, path] of [
      ["GET", ["settings", "..", "x"]],
      ["DELETE", ["settings"]],
      ["GET", [""]],
      ["PUT", ["governance-requirements", "0"]],
      ["DELETE", ["governance-requirements", "1;drop"]],
      ["POST", ["governance-requirements", "1"]],
    ] as const) {
      expect((await proxyInsights(req(method), [...path], "t", d)).status).toBe(
        404,
      );
    }
    expect(fetchMock).not.toHaveBeenCalled();

    expect(
      (
        await proxyInsights(
          req("PUT", "http://admin.test/x", "{}"),
          ["governance-requirements", "12"],
          "t",
          d,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await proxyInsights(
          req("POST", "http://admin.test/x", "{}"),
          ["governance-requirements", "suggested"],
          "t",
          d,
        )
      ).status,
    ).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("forwards only safe PDF parameters and streams the file", async () => {
    const pdf = new Response("%PDF-1.4", {
      headers: {
        "content-type": "application/pdf",
        "content-disposition":
          'attachment; filename="report-support-20261001-20261031.pdf"',
      },
    });
    const { deps: d, fetchMock } = deps(pdf);
    const response = await proxyInsights(
      req(
        "GET",
        "http://admin.test/api/insights/pdf?domain=support&date_from=2026-10-01&date_to=2026-10-31&compare=1&token=evil&domain2=x",
      ),
      ["pdf"],
      "secret",
      d,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toContain(
      "report-support-20261001-20261031.pdf",
    );
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      URL,
      RequestInit,
    ];
    expect(url.pathname).toBe("/api/admin/insights/pdf");
    expect([...url.searchParams.keys()].sort()).toEqual([
      "compare",
      "date_from",
      "date_to",
      "domain",
    ]);
    expect((init.headers as Record<string, string>).authorization).toBe(
      "Bearer secret",
    );
  });

  it("does not pass a non-PDF upstream answer as a file", async () => {
    const { deps: d } = deps(Response.json({ message: "x" }, { status: 500 }));
    const response = await proxyInsights(req("GET"), ["pdf"], "t", d);
    expect(response.status).toBe(502);
  });

  it("keeps validation errors for the form", async () => {
    const { deps: d } = deps(
      Response.json(
        { message: "bad", errors: { title: ["اكتب اسم المتطلب."] } },
        { status: 422 },
      ),
    );
    const response = await proxyInsights(
      req("POST", "http://admin.test/x", "{}"),
      ["governance-requirements"],
      "t",
      d,
    );
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      errors: { title: ["اكتب اسم المتطلب."] },
    });
  });
});

describe("insights contract", () => {
  it("accepts a report with only the enabled domains", () => {
    const kpi = {
      key: "received",
      label: "طلبات واردة",
      value: 3,
      previous: 2,
      change: 50,
      unit: "",
      better: "up",
      hint: null,
    };
    const parsed = insightsSchema.parse({
      data: {
        period: {
          date_from: "2026-10-01",
          date_to: "2026-10-31",
          days: 31,
          bucket: "day",
          timezone: "Asia/Riyadh",
        },
        previous: null,
        enabled: [{ key: "support", label: "الدعم" }],
        domains: {
          support: {
            key: "support",
            label: "الدعم",
            kpis: [kpi],
            kinds: [],
            status_distribution: [],
            trend: {
              buckets: ["2026-10-01"],
              series: [{ key: "received", label: "وارد", values: [3] }],
            },
            aging: [],
            top_support_types: [],
            top_cities: [],
            top_project_types: [],
            median_days: null,
          },
        },
        attention: [],
        settings: {
          support_target_days: 30,
          feedback_target_days: 7,
          satisfaction_target: 80,
        },
        generated_at: "2026-11-12 10:00",
      },
    });
    expect(parsed.data.domains.feedback).toBeUndefined();
    expect(parsed.data.domains.support?.highlights).toEqual([]);
  });
});
