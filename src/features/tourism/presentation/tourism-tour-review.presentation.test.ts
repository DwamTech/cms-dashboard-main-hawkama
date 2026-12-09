import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(resolve(process.cwd(), "src/features/tourism/presentation/tourism-admin-view.tsx"), "utf8");

describe("guide tour rejection review UI", () => {
  it("requires and retains an Arabic rejection reason after the status update", () => {
    expect(source).toContain("سبب رفض الجولة مطلوب.");
    expect(source).toContain("سبب الرفض (مطلوب، 2000 حرف كحد أقصى)");
    expect(source).toContain("required onChange");
    expect(source).toContain("tour.rejection_reason");
    expect(source).toContain("سبب الرفض: ");
    expect(source).toContain("setTour(intent === \"approve\"");
  });
});
