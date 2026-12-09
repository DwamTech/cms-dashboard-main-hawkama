import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { apiSuccess } from "@/core/api/api-response";
import type { ServerApiClient } from "@/core/api/server-api-client.core";
import {
  getPreviousSupportRequests,
  listSupportRequests,
  updateSupportRequest,
  updateInstitutionalSupportRequest,
} from "./support-requests-bff.core";
import {
  normalizeSupportRequestQuery,
  supportRequestUpdateSchema,
} from "./support-requests.contracts";
import {
  ACTIONS,
  supportActionValues,
  supportRowActions,
} from "./components/support-row-actions";
import {
  planBulkAction,
  runBulkUpdate,
} from "./components/support-bulk-actions";
import { SupportStorageTabs } from "./components/support-storage-tabs";
import {
  SupportTimelineCard,
  SupportWorkspaceHeader,
} from "./components/support-request-workspace";
import { SupportKpiGrid } from "./components/support-list-parts";
import { SupportDashboardOverview } from "./components/support-dashboard-overview";
import { buildSupportReportUrl } from "./components/support-pdf-link";

const record = {
  id: 1,
  request_number: "0001",
  name: "Synthetic",
  status: "completed" as const,
  storage_state: "archived" as const,
};
const request = (body: object) =>
  new Request("https://dashboard.example.test/api/support-requests/1", {
    method: "PATCH",
    body: JSON.stringify(body),
  });
describe("previous request gateway", () => {
  it("requires a session and forwards only a type-scoped detail path and page", async () => {
    const upstream = vi
      .fn()
      .mockResolvedValue(
        apiSuccess({ state: "ready", items: [], page: 2, has_more: false }),
      );
    const client = { request: upstream } as unknown as ServerApiClient;
    expect(
      (await getPreviousSupportRequests("individual", "4", "2", client)).status,
    ).toBe(401);
    expect(
      (await getPreviousSupportRequests("other", "4", "2", client, "session"))
        .status,
    ).toBe(404);
    expect(
      (
        await getPreviousSupportRequests(
          "institutional",
          "4",
          "501",
          client,
          "session",
        )
      ).status,
    ).toBe(422);
    expect(upstream).not.toHaveBeenCalled();
    expect(
      (
        await getPreviousSupportRequests(
          "institutional",
          "4",
          "2",
          client,
          "session",
        )
      ).status,
    ).toBe(200);
    expect(upstream).toHaveBeenCalledExactlyOnceWith(
      "/admin/support-management/institutional/4/previous",
      expect.objectContaining({
        authorization: "Bearer session",
        query: { page: "2" },
        cache: "no-store",
      }),
    );
  });
});

describe("shared support storage and workflow", () => {
  it("does not replace decisions in single or bulk archive/trash/restore payloads", async () => {
    for (const id of ["archive", "unarchive", "delete", "restore"] as const) {
      const values = supportActionValues(ACTIONS[id]);
      expect(values).not.toHaveProperty("status");
      expect(supportRequestUpdateSchema.safeParse(values).success).toBe(true);
    }
    expect(
      supportRowActions("completed", true, "archived").map(
        (action) => action.id,
      ),
    ).toEqual(["unarchive", "delete"]);
    expect(
      supportRowActions("rejected", true, "trashed").map((action) => action.id),
    ).toEqual(["restore"]);
    const plan = planBulkAction(
      [record, { ...record, id: 2, storage_state: "trashed" }],
      "unarchive",
      true,
    );
    expect(plan.eligible.map((row) => row.id)).toEqual([1]);
    const update = vi.fn().mockResolvedValue({});
    await runBulkUpdate(
      plan.eligible,
      supportActionValues(ACTIONS.unarchive),
      update,
    );
    expect(update).toHaveBeenCalledExactlyOnceWith("1", {
      storage_action: "unarchive",
    });
  });
  it("maps existing archive/trash bookmarks to the independent storage filter without inventing a workflow", () => {
    const archived = normalizeSupportRequestQuery({
      status: "archived",
      storage_state: "active",
    });
    expect(archived.storage_state).toBe("archived");
    expect(archived.status).toBeUndefined();
    const trash = normalizeSupportRequestQuery({ status: "deleted" });
    expect(trash.storage_state).toBe("trashed");
    expect(trash.status).toBeUndefined();
    const completedArchive = normalizeSupportRequestQuery({
      status: "completed",
      storage_state: "archived",
    });
    expect(completedArchive.status).toBe("completed");
    expect(completedArchive.storage_state).toBe("archived");
  });
  it("rejects ambiguous or decision-mutating storage payloads", () => {
    for (const values of [
      {},
      { status: "completed", storage_action: "trash" },
      { storage_action: "trash", rejection_reason: "overwrite" },
      { storage_action: "restore", admin_response_message: null },
    ])
      expect(supportRequestUpdateSchema.safeParse(values).success).toBe(false);
    expect(
      supportRequestUpdateSchema.safeParse({ status: "rejected" }).success,
    ).toBe(false);
  });
  it("forwards independent filters and storage commands through the same authorized generic API", async () => {
    const upstream = vi.fn().mockResolvedValue(apiSuccess({}));
    const client = { request: upstream } as unknown as ServerApiClient;
    await listSupportRequests(
      new Request(
        "https://dashboard.example.test/api/support-requests?status=completed&storage_state=archived",
      ),
      client,
      "synthetic-token",
    );
    expect(upstream).toHaveBeenLastCalledWith(
      "/admin/support-management/individual",
      expect.objectContaining({
        query: expect.objectContaining({
          status: "completed",
          storage_state: "archived",
        }),
        authorization: "Bearer synthetic-token",
      }),
    );
    await updateSupportRequest(
      "1",
      request({ storage_action: "trash" }),
      client,
      "synthetic-token",
    );
    expect(upstream).toHaveBeenLastCalledWith(
      "/admin/support-management/individual/1",
      expect.objectContaining({
        method: "PATCH",
        body: { storage_action: "trash" },
      }),
    );
    await updateInstitutionalSupportRequest(
      "2",
      request({ storage_action: "restore" }),
      client,
      "synthetic-token",
    );
    expect(upstream).toHaveBeenLastCalledWith(
      "/admin/support-management/institutional/2",
      expect.objectContaining({
        method: "PATCH",
        body: { storage_action: "restore" },
      }),
    );
    const before = upstream.mock.calls.length;
    expect(
      (
        await updateSupportRequest(
          "1",
          request({ storage_action: "trash" }),
          client,
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await updateSupportRequest(
          "../2",
          request({ storage_action: "trash" }),
          client,
          "synthetic-token",
        )
      ).status,
    ).toBe(404);
    expect(upstream.mock.calls.length).toBe(before);
  });
  it("renders storage tabs separately and preserves the workflow timeline presentation", () => {
    const tabs = renderToStaticMarkup(
      <SupportStorageTabs
        enabled
        value="archived"
        controls="rows"
        counts={{ active: 2, archived: 3, trashed: 1 }}
        onChange={() => {}}
      />,
    );
    expect(tabs).toContain('aria-selected="true"');
    expect(tabs).toContain("الأرشيف");
    expect(tabs).not.toContain("مرفوض");
    const timeline = renderToStaticMarkup(
      <SupportTimelineCard
        received="2026-11-01"
        updated="2026-11-17"
        timeZone="Asia/Bahrain"
        events={[
          {
            id: 1,
            category: "workflow",
            action: "status_changed",
            from_status: "pending",
            to_status: "completed",
            from_storage: "active",
            to_storage: "active",
            created_at: "2026-11-01T12:00:00Z",
          },
          {
            id: 2,
            category: "storage",
            action: "archive",
            from_status: "completed",
            to_status: "completed",
            from_storage: "active",
            to_storage: "archived",
            created_at: "2026-11-02T12:00:00Z",
          },
        ]}
      />,
    );
    expect(timeline).toContain("مكتمل");
    expect(timeline).toContain("أرشفة");
    expect(timeline).toContain("قرار المعالجة محفوظ");
    const header = renderToStaticMarkup(
      <SupportWorkspaceHeader
        kind="individual"
        id={1}
        kindLabel="طلب"
        name="Synthetic AAL"
        requestNumber="1"
        status="pending"
        storageState="trashed"
        backHref="/dashboard"
        facts={[]}
        pdf={false}
        onChanged={() => {}}
      />,
    );
    expect(header).not.toContain("قبول الطلب");
    expect(header).toContain("Synthetic AAL");
    expect(header).not.toContain("بن قاسم");
  });
  it("keeps workflow statistics independent of archive counts and names unknown historical decisions honestly", () => {
    const summary = {
      total: 3,
      by_status: { completed: 2, deleted: 1 },
      workflow_counts: { completed: 2, unknown: 1 },
      by_storage: { active: 1, archived: 2, trashed: 1 },
      undated: 0,
      trend: [],
    };
    const kpis = renderToStaticMarkup(
      <SupportKpiGrid
        heading="طلبات"
        total={3}
        byStatus={summary.workflow_counts}
        byStorage={summary.by_storage}
      />,
    );
    expect(kpis).toContain("مؤرشف (تخزين)");
    expect(kpis).toContain("حالة معالجة تاريخية غير موثقة");
    const overview = renderToStaticMarkup(
      <SupportDashboardOverview
        data={{
          individual: summary,
          institutional: summary,
          interval: "month",
          timezone: "Asia/Bahrain",
        }}
        query={{}}
      />,
    );
    expect(overview).toContain("معالجة تاريخية غير موثقة");
    expect(overview).toContain("storage_state=all");
    expect(overview).not.toContain("<dt>محذوف</dt>");
    expect(overview).not.toContain("<dt>مؤرشف</dt>");
  });
  it("exports the exact independent storage filter and does not ask for attachments in bulk", () => {
    const url = new URL(
      buildSupportReportUrl(
        "individual",
        { status: "completed", storage_state: "archived" },
        { format: "detailed" },
      ),
      "https://dashboard.example.test",
    );
    expect(url.searchParams.get("storage_state")).toBe("archived");
    expect(url.searchParams.get("status")).toBe("completed");
    expect(url.searchParams.get("format")).toBe("detailed");
    expect(url.searchParams.has("attachments")).toBe(false);
  });
});
