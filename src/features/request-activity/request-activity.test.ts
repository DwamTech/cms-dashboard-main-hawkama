import { describe, it, expect, vi } from "vitest";
import { createServerApiClient } from "@/core/api/server-api-client.core";
import { loadRequestActivity } from "./request-activity.core";
import {
  withActivityBadges,
  activityNavigationCategories,
} from "./request-activity-navigation";
import { categoryDetailHref } from "./request-activity.contracts";

describe("authorized request activity", () => {
  it("uses pending/new filter totals, bounds recent lists and strips private fields", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      const status = url.searchParams.get("status");
      return Response.json({
        total: status ? 2 : 19,
        data: status
          ? []
          : [
              {
                id: 4,
                request_number: "TEST-4",
                status: "pending",
                created_at: "2026-11-10T08:00:00Z",
                phone_number: "PRIVATE",
                message: "PRIVATE",
              },
            ],
      });
    });
    const client = createServerApiClient({
      baseUrl: () => "https://synthetic.test/api",
      fetch: fetcher,
    });
    const data = await loadRequestActivity(client, "synthetic-token", [
      "individual",
      "complaint",
    ]);
    expect(data.categories.individual?.new).toBe(2);
    expect(data.categories.individual?.total).toBe(19);
    expect(data.categories.institutional).toBeUndefined();
    expect(JSON.stringify(data)).not.toContain("PRIVATE");
    expect(fetcher).toHaveBeenCalledTimes(4);
    const urls = fetcher.mock.calls.map((call) => String(call[0]));
    expect(urls.some((url) => url.includes("status=pending"))).toBe(true);
    expect(urls.some((url) => url.includes("status=new"))).toBe(true);
  });
  it("omits forbidden queues and distinguishes unavailable queues from zero", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) =>
      Response.json(
        {},
        { status: String(input).includes("individual") ? 403 : 503 },
      ),
    );
    const result = await loadRequestActivity(
      createServerApiClient({
        baseUrl: () => "https://synthetic.test/api",
        fetch: fetcher,
      }),
      "test",
      ["individual", "suggestion"],
    );
    expect(result.categories).toEqual({});
    expect(result.failed).toEqual(["suggestion"]);
  });
  it("links each category to the correct detail route and exposes separate feedback filters", () => {
    expect(categoryDetailHref("individual", 3)).toBe(
      "/dashboard/support-requests/individual/3",
    );
    expect(categoryDetailHref("institutional", 4)).toBe(
      "/dashboard/support-requests/institutional/4",
    );
    expect(categoryDetailHref("complaint", 5)).toBe("/dashboard/feedback/5");
    expect(categoryDetailHref("suggestion", 6)).toBe("/dashboard/feedback/6");
    const nav = [
      { id: "feedback", label: "Feedback", href: "/dashboard/feedback" },
    ];
    expect(activityNavigationCategories(nav)).toEqual([
      "complaint",
      "suggestion",
    ]);
    const output = withActivityBadges(nav, {
      categories: {
        complaint: { total: 9, new: 0, recent: [] },
        suggestion: { total: 10, new: 3, recent: [] },
      },
      failed: [],
    });
    expect(output[0]?.children?.[0]?.notification?.count).toBe(0);
    expect(output[0]?.children?.[1]?.notification?.count).toBe(3);
  });
});
