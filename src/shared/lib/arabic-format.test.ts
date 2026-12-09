import { describe, expect, it } from "vitest";

import {
  formatArabicFileSize,
  formatArabicNumber,
  toArabicDigits,
  withDisplayDigits,
} from "./arabic-format";

describe("Display formatting (English digits everywhere)", () => {
  it("keeps digits Latin and the surrounding text untouched", () => {
    expect(toArabicDigits("BOOK-2026 / 015558558579")).toBe(
      "BOOK-2026 / 015558558579",
    );
    expect(toArabicDigits("طلب ٢٠٢٦")).toBe("طلب 2026");
  });

  it("formats numbers with English digits", () => {
    expect(formatArabicNumber(123456)).toMatch(/^123.456$/);
    expect(formatArabicNumber(123456)).not.toMatch(/[٠-٩]/);
  });

  it("uses Gregorian dates with Saudi locales and Linux or browser defaults", () => {
    for (const locale of ["ar-SA", "ar-SA-u-ca-islamic-umalqura", "ar-EG"]) {
      const formatter = new Intl.DateTimeFormat(withDisplayDigits(locale), {
        year: "numeric",
        timeZone: "UTC",
      });
      expect(formatter.resolvedOptions().calendar).toBe("gregory");
      expect(formatter.format(new Date("2026-05-24T00:00:00Z"))).toBe("2026");
    }
  });

  it("formats file sizes with English digits", () => {
    expect(formatArabicFileSize(1536 * 1024, 1)).toBe("1.5 MB");
    expect(formatArabicFileSize(140 * 1024)).toBe("140 KB");
  });
});
