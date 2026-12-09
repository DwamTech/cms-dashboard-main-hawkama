import { describe, expect, it } from "vitest";
import {
  facilityStatFields,
  facilityStatsInputSchema,
  facilityStatsSchema,
} from "./facility-stats.contracts";

describe("facility statistics contracts", () => {
  it("covers the four public counters in the site's order", () => {
    expect(facilityStatFields.map((field) => field.key)).toEqual([
      "partnerships",
      "publications",
      "institutions",
      "individuals",
    ]);
  });
  it("sends the numbers as typed and rejects extra fields", () => {
    expect(
      facilityStatsInputSchema.safeParse({
        partnerships: "١٦",
        publications: "1,065",
        institutions: "",
        individuals: "221",
      }).success,
    ).toBe(true);
    expect(
      facilityStatsInputSchema.safeParse({
        partnerships: "1",
        publications: "1",
        institutions: "1",
        individuals: "1",
        other: "x",
      }).success,
    ).toBe(false);
  });
  it("accepts only whole non-negative numbers from the backend", () => {
    expect(
      facilityStatsSchema.safeParse({
        partnerships: 0,
        publications: 1,
        institutions: 2,
        individuals: 3,
      }).success,
    ).toBe(true);
    expect(
      facilityStatsSchema.safeParse({
        partnerships: -1,
        publications: 1,
        institutions: 2,
        individuals: 3,
      }).success,
    ).toBe(false);
  });
});
