import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { formatTourismMoney } from "./tourism-money";

const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("formatTourismMoney", () => {
  it("formats Tourism amounts in Saudi Riyal", () => {
    expect(formatTourismMoney(50)).toBe("50 ر.س");
    expect(formatTourismMoney("125.5")).toBe("125.5 ر.س");
  });

  it("uses a safe empty value for invalid amounts", () => {
    expect(formatTourismMoney(null)).toBe("—");
  });

  it("keeps Tourism booking, audit, tour, and package price displays in Saudi Riyal", () => {
    const booking = source("src/features/tourism/presentation/bookings-view.tsx");
    const audit = source("src/features/tourism/presentation/booking-audit-format.ts");
    const tours = source("src/features/tourism/presentation/tourism-admin-view.tsx");
    const packages = source("src/features/tourism/presentation/packages-view.tsx");

    expect(booking).toContain("formatTourismMoney(booking.total_amount)");
    expect(booking).toContain("formatTourismMoney(amount)");
    expect(audit).toContain("formatTourismMoney(amount)");
    expect(tours).toContain("formatTourismMoney(tour.association_price)");
    expect(packages).toContain("formatTourismMoney(item.adult_price)");
    expect(packages).toContain("formatTourismMoney(item.child_price)");
    expect(`${booking}${audit}${tours}${packages}`).not.toMatch(/ج\.م|EGP/);
  });
});
