import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import {
  availableBulkActions,
  bulkResultMessage,
  planBulkAction,
  runBulkUpdate,
  SupportBulkBar,
  SupportRowSelect,
  SupportSelectAll,
  type BulkItem,
} from "./components/support-bulk-actions";
import { SupportRequestClientError } from "./support-requests.client";
import { supportRequestUpdateSchema } from "./support-requests.contracts";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

const item = (
  id: number,
  status: BulkItem["status"],
  extra: Partial<BulkItem> = {},
): BulkItem => ({
  id,
  status,
  request_number: `SR-${id}`,
  name: `Applicant ${id}`,
  ...extra,
});

const mixed = [
  item(1, "pending"),
  item(2, "documents_review"),
  item(3, "completed"),
  item(4, "archived"),
  item(5, "rejected"),
];

describe("bulk action eligibility (same rules as the row actions)", () => {
  it("accept/reject only apply to open requests; the rest are listed as skipped", () => {
    const accept = planBulkAction(mixed, "accept", false);
    expect(accept.eligible.map((entry) => entry.id)).toEqual([1, 2]);
    expect(accept.skipped.map((entry) => entry.id)).toEqual([3, 4, 5]);
    expect(planBulkAction(mixed, "reject", false).eligible).toHaveLength(2);
  });

  it("archive skips what is already archived", () => {
    expect(
      planBulkAction(mixed, "archive", false).eligible.map((entry) => entry.id),
    ).toEqual([1, 2, 3, 5]);
  });

  it("delete and restore exist only where soft delete is on", () => {
    const withDeleted = [...mixed, item(6, "deleted")];
    expect(planBulkAction(withDeleted, "delete", false).eligible).toHaveLength(
      0,
    );
    expect(planBulkAction(withDeleted, "restore", false).eligible).toHaveLength(
      0,
    );
    expect(
      planBulkAction(withDeleted, "delete", true).eligible.map(
        (entry) => entry.id,
      ),
    ).toEqual([1, 2, 3, 4, 5]);
    expect(
      planBulkAction(withDeleted, "restore", true).eligible.map(
        (entry) => entry.id,
      ),
    ).toEqual([6]);
  });

  it("offers only actions at least one selected request can take, in a fixed order", () => {
    expect(
      availableBulkActions(mixed, false).map((entry) => entry.action.id),
    ).toEqual(["accept", "reject", "archive"]);
    expect(availableBulkActions([item(9, "archived")], false)).toEqual([]);
    expect(
      availableBulkActions([item(9, "deleted")], true).map(
        (entry) => entry.action.id,
      ),
    ).toEqual(["restore"]);
  });
});

describe("running a bulk update", () => {
  it("sends the same body as a single update to every eligible request", async () => {
    const update = vi.fn().mockResolvedValue({});
    const values = supportRequestUpdateSchema.parse({
      status: "rejected",
      rejection_reason: "مستندات ناقصة",
    });
    const result = await runBulkUpdate(
      [item(1, "pending"), item(2, "pending")],
      values,
      update,
    );
    expect(update).toHaveBeenCalledTimes(2);
    expect(update).toHaveBeenCalledWith("1", values);
    expect(update).toHaveBeenCalledWith("2", values);
    expect(result.succeeded).toHaveLength(2);
    expect(result.failed).toHaveLength(0);
    expect(result.notRun).toHaveLength(0);
  });

  it("keeps going after one request fails and reports it", async () => {
    const update = vi.fn(async (id: string) => {
      if (id === "2") throw new SupportRequestClientError(422);
      if (id === "3") throw new Error("network");
    });
    const items = [1, 2, 3, 4].map((id) => item(id, "pending"));
    const progress: number[] = [];
    const result = await runBulkUpdate(
      items,
      { status: "archived" },
      update,
      (done) => progress.push(done),
    );
    expect(result.succeeded.map((entry) => entry.id).sort()).toEqual([1, 4]);
    expect(result.failed.map((failure) => failure.item.id).sort()).toEqual([
      2, 3,
    ]);
    expect(
      result.failed.find((failure) => failure.item.id === 2)?.message,
    ).toBe("البيانات المرسلة غير صالحة.");
    expect(
      result.failed.find((failure) => failure.item.id === 3)?.message,
    ).toBe("تعذر تحديث حالة الطلب.");
    expect(progress.at(-1)).toBe(4);
  });

  it("stops the rest when the session ends (401/403) instead of half-running silently", async () => {
    const update = vi.fn(async (id: string) => {
      if (id === "2") throw new SupportRequestClientError(401);
    });
    const items = Array.from({ length: 8 }, (_, index) =>
      item(index + 1, "pending"),
    );
    const result = await runBulkUpdate(
      items,
      { status: "archived" },
      update,
      undefined,
      1,
    );
    expect(result.succeeded.map((entry) => entry.id)).toEqual([1]);
    expect(result.failed.map((failure) => failure.item.id)).toEqual([2]);
    expect(result.notRun.map((entry) => entry.id)).toEqual([3, 4, 5, 6, 7, 8]);
    expect(update).toHaveBeenCalledTimes(2);
    expect(bulkResultMessage("أرشفة", result)).toContain("لانتهاء الجلسة");
  });

  it("never runs more updates at once than the concurrency limit", async () => {
    let active = 0;
    let peak = 0;
    const update = async () => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 2));
      active--;
    };
    await runBulkUpdate(
      Array.from({ length: 12 }, (_, index) => item(index + 1, "pending")),
      { status: "archived" },
      update,
    );
    expect(peak).toBeLessThanOrEqual(3);
    expect(peak).toBeGreaterThan(1);
  });

  it("a rejection without a reason is still refused by the shared contract", () => {
    expect(
      supportRequestUpdateSchema.safeParse({ status: "rejected" }).success,
    ).toBe(false);
  });
});

describe("bulk controls markup", () => {
  it("select-all and row boxes are labelled for assistive tech", () => {
    const all = renderToStaticMarkup(
      <SupportSelectAll
        checked={false}
        indeterminate
        onChange={() => undefined}
      />,
    );
    expect(all).toContain('aria-label="تحديد كل طلبات هذه الصفحة"');
    const row = renderToStaticMarkup(
      <SupportRowSelect
        checked
        requestNumber="SR-7"
        onChange={() => undefined}
      />,
    );
    expect(row).toContain("تحديد الطلب SR-7");
    expect(row).toContain("checked");
  });

  it("the bar stays hidden with no selection and counts the selection otherwise", () => {
    const props = {
      kind: "individual" as const,
      softDelete: false,
      onClear: () => undefined,
      onFinished: () => undefined,
    };
    expect(
      renderToStaticMarkup(<SupportBulkBar {...props} selectedItems={[]} />),
    ).toBe("");
    const html = renderToStaticMarkup(
      <SupportBulkBar {...props} selectedItems={mixed} />,
    );
    expect(html).toContain("الإجراءات الجماعية");
    expect(html).toContain("<strong>5</strong>");
    expect(html).toContain("إجراء جماعي");
    expect(html).toContain("إلغاء التحديد");
  });

  it("only shows a bar notice when nothing can be done to the selected statuses", () => {
    const html = renderToStaticMarkup(
      <SupportBulkBar
        kind="institutional"
        softDelete={false}
        selectedItems={[item(1, "archived")]}
        onClear={() => undefined}
        onFinished={() => undefined}
      />,
    );
    expect(html).toContain("لا يتوفر إجراء جماعي");
  });
});

describe("both lists wire the selection in", () => {
  for (const file of [
    "./components/support-requests-list.tsx",
    "./components/institutional-support-requests-list.tsx",
  ]) {
    it(`${file} has select-all, row boxes and the bulk bar for every deployment`, () => {
      const source = read(file);
      expect(source).toContain("<SupportSelectAll");
      expect(source).toContain("<SupportRowSelect");
      expect(source).toContain("<SupportBulkBar");
      expect(source).toContain("styles.colSelect");
      // Not gated behind the Bin Qasim reports flag: AAL has no row actions in its list.
      expect(source).not.toMatch(/reportsEnabled\s*&&\s*\(?\s*<SupportBulkBar/);
    });
  }
});
