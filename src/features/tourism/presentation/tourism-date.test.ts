import { describe, expect, it } from "vitest";
import { formatTourismDate } from "./tourism-date";

describe("Tourism date presentation", () => {
  it("formats date-only package values without exposing ISO text or shifting the day", () => {
    const result = formatTourismDate("2026-10-01");
    expect(result).not.toContain("2026-");
    expect(result).toMatch(/01.*10.*2026/);
  });

  it("formats slot timestamps and handles invalid input safely", () => {
    expect(formatTourismDate("2026-10-01T08:00:00.000Z", true)).not.toContain("T08:00:00");
    expect(formatTourismDate("not-a-date")).toBe("—");
  });
});
