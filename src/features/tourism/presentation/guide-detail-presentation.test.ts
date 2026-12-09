import { describe, expect, it } from "vitest";
import {
  formatGuideAvailabilityTime,
  formatGuideDetailDate,
  formatGuideWeekday,
  isPreviewableGuideAttachment,
} from "./guide-detail-presentation";

describe("guide details presentation", () => {
  it("formats valid ISO dates and handles missing or invalid values safely", () => {
    expect(formatGuideDetailDate("2002-10-01T00:00:00.000000Z")).not.toContain("T00:00:00");
    expect(formatGuideDetailDate(null)).toBe("—");
    expect(formatGuideDetailDate("not-a-date")).toBe("—");
  });

  it("allows browser preview only for supported protected file types", () => {
    expect(isPreviewableGuideAttachment("image/jpeg")).toBe(true);
    expect(isPreviewableGuideAttachment("application/pdf")).toBe(true);
    expect(isPreviewableGuideAttachment("application/octet-stream")).toBe(false);
  });

  it("localizes guide availability days and removes backend seconds from times", () => {
    expect(formatGuideWeekday(0)).toBe("الأحد");
    expect(formatGuideWeekday(6)).toBe("السبت");
    expect(formatGuideWeekday(7)).toBe("—");
    expect(formatGuideAvailabilityTime("09:30:00")).not.toContain("09:30:00");
    expect(formatGuideAvailabilityTime("invalid")).toBe("—");
  });
});
