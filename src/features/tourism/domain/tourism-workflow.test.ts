import { describe, expect, it } from "vitest";
import { tourNextAction, tourWorkflow } from "./tourism-workflow";

describe("admin tour next action", () => {
  it("uses actual price, commission and approval states", () => {
    expect(tourNextAction({ status: "draft", association_price: null }, "admin")).toBe("تحديد سعر الجمعية");
    expect(tourNextAction({ status: "draft", association_price: 50, commission_status: "pending" }, "admin")).toBe("مراجعة العمولة");
    expect(tourNextAction({ status: "pending_approval", association_price: 50, commission_status: "approved" }, "admin")).toBe("اعتماد الجولة أو رفضها");
    expect(tourNextAction({ status: "active", association_price: 50, commission_status: "approved", is_ready_for_booking: true }, "admin")).toBe("نشطة وجاهزة للحجز");
  });
  it("marks a single current step from backend values", () => {
    const steps = tourWorkflow({ status: "draft", association_price: 50, commission_status: "pending" });
    expect(steps.map((step) => step.state)).toEqual(["done", "done", "done", "current", "waiting", "waiting"]);
  });
});
