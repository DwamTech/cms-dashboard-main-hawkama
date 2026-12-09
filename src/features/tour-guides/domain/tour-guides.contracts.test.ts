import { describe, expect, it } from "vitest";

import { formatTourTime } from "./tour-guides.contracts";

describe("tour guide display formatting", () => {
  it.each([
    ["00:00", "12:00 صباحًا"],
    ["09:05", "9:05 صباحًا"],
    ["12:30", "12:30 مساءً"],
    ["18:45", "6:45 مساءً"],
    ["23:59:00", "11:59 مساءً"],
  ])("formats %s as a 12-hour time", (value, expected) => {
    expect(formatTourTime(value)).toBe(expected);
  });

  it("preserves an unexpected backend value", () => {
    expect(formatTourTime("مساءً")).toBe("مساءً");
  });
});
