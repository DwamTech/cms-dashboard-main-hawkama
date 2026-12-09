import { describe, expect, it } from "vitest";
import { slugFromPageTitle } from "./page-slug";

describe("slugFromPageTitle", () => {
  it("keeps Arabic letters and digits and removes marks and punctuation", () => {
    expect(slugFromPageTitle("  مَجْلِس الإدارة – ٢٠٢٦  ")).toBe(
      "مجلس-الإدارة-٢٠٢٦",
    );
  });

  it("normalizes case and separators in Latin titles", () => {
    expect(slugFromPageTitle("Board & Directors / 2026")).toBe(
      "board-directors-2026",
    );
    expect(slugFromPageTitle(" - / ✨ - ")).toBe("");
  });

  it("limits the slug to 180 characters without a trailing separator", () => {
    const word = "أ".repeat(179);
    expect(slugFromPageTitle(word + " زائد")).toBe(word);
    expect(slugFromPageTitle("أ".repeat(181))).toHaveLength(180);
  });

  it("transliterates Arabic governance titles for ASCII-only deployments", () => {
    expect(slugFromPageTitle("مَجْلِس الإدارة – ٢٠٢۶", true)).toBe("mjls-aladarh-2026");
    expect(slugFromPageTitle("About: Café & Team", true)).toBe("about-cafe-team");
  });
});
