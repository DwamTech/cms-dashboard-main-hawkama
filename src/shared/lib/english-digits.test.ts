import { afterEach, describe, expect, it, vi } from "vitest";
import {
  displayDigits,
  formatArabicDate,
  formatArabicNumber,
  toArabicDigits,
  withDisplayDigits,
} from "./arabic-format";

/** The dashboard uses English digits everywhere, whatever the deployment flag says. */
describe("English digits everywhere", () => {
  afterEach(() => vi.unstubAllEnvs());
  for (const flag of [undefined, "false", "true"]) {
    it(`flag ${String(flag)}`, () => {
      if (flag !== undefined)
        vi.stubEnv("NEXT_PUBLIC_BINQASIM_ENGLISH_DIGITS", flag);
      expect(withDisplayDigits("ar-EG")).toContain("latn");
      expect(formatArabicNumber(1234567)).toMatch(/^[0-9,٬.]+$/);
      expect(formatArabicNumber(1234567)).not.toMatch(/[٠-٩]/);
      expect(
        formatArabicDate("2026-11-12", { dateStyle: "long" }),
      ).not.toMatch(/[٠-٩]/);
      expect(displayDigits("٠٥٠ ١٢٣")).toBe("050 123");
      expect(toArabicDigits(2026)).toBe("2026");
      expect(
        new Date("2026-11-12T10:00:00Z").toLocaleString(
          withDisplayDigits("ar"),
          { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" },
        ),
      ).not.toMatch(/[٠-٩]/);
    });
  }
});
