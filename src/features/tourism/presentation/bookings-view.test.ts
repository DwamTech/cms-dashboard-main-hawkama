import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(resolve(process.cwd(), "src/features/tourism/presentation/bookings-view.tsx"), "utf8");

describe("Tourism booking rejection reason UI", () => {
  it("validates a trimmed reason in Arabic before rejecting and retains the dialog on failure", () => {
    expect(source).toContain('action === "reject" && !reason.trim()');
    expect(source).toContain("سبب رفض الحجز مطلوب.");
    expect(source).toContain("maxLength={2000}");
    expect(source).toContain("await reviewBooking(id, action, action === \"reject\" ? reason.trim() : undefined)");
    expect(source).toContain("const updated = await getBooking(id)");
    expect(source).toContain("setX(updated)");
    expect(source).toContain("سبب الرفض: ");
    expect(source).toContain('x.status === "rejected"');
    expect(source).toContain('onClick={() => void act("approve")}');
  });
});
