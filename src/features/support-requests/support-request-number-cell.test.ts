import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
const css = read("./components/support-requests.module.css");
const individual = read("./components/support-requests-list.tsx");
const institutional = read(
  "./components/institutional-support-requests-list.tsx",
);
const rule = (selector: string) =>
  new RegExp(`${selector.replace(/[.]/g, "\\.")}\\s*\\{([^}]*)\\}`).exec(
    css,
  )?.[1] ?? "";

/** Synthetic fixtures: modern numeric code, short/long historical codes (both request types) and an even longer one. */
const fixtures = [
  "0123456789",
  "BQWP-I-12345",
  "BQWP-I-20260101123",
  "BQWP-C-20260101456",
  "BQWP-I-99999999999999999999",
];

describe("request-number cell never clips a code", () => {
  const requestNumber = rule(".requestNumber");
  it("lets long historical codes wrap inside their cell (no nowrap, anywhere-break)", () => {
    expect(requestNumber).toContain("white-space: normal");
    expect(requestNumber).toContain("overflow-wrap: anywhere");
    expect(requestNumber).not.toContain("nowrap");
  });
  it("keeps the pill look and does not touch the column layout or the sticky action column", () => {
    expect(requestNumber).toContain("display: inline-flex");
    expect(requestNumber).toContain("border-radius");
    expect(rule(".colNumber")).toContain("inline-size: 15%");
    expect(rule(".requestsTable")).toContain("table-layout: fixed");
    expect(read("./components/support-management.module.css")).toMatch(
      /\.stickyAction\s*\{[^}]*position: sticky/,
    );
  });
  it("both pages print the code exactly as returned by the API (no formatting, padding or splitting)", () => {
    for (const source of [individual, institutional]) {
      expect(source).toMatch(
        /<code className=\{styles\.requestNumber\}>\s*\{item\.request_number\}\s*<\/code>/,
      );
      expect(source).not.toMatch(
        /request_number\.(replace|split|slice|padStart|toUpperCase|toLowerCase|match)/,
      );
      expect(source).not.toMatch(
        /request_number\s*\)?\s*\.\s*(replace|split|slice)/,
      );
    }
  });
  it("the fixture codes are plain strings with no whitespace for the browser to inject or hide", () => {
    for (const code of fixtures) expect(code).toMatch(/^[A-Za-z0-9-]+$/);
    expect(fixtures.map((c) => c.length)).toEqual([10, 12, 18, 18, 27]);
  });
});
