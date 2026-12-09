import { describe, expect, it } from "vitest";

import {
  getTourismStatusLabel,
  guideNotificationSchema,
  laravelPaginationSchema,
  mapTourismError,
  tourismGuideSchema,
  tourismStatuses,
} from "./tourism.foundation";

describe("Tourism frontend foundation", () => {
  it("maps every verified status to a readable Arabic label", () => {
    for (const values of Object.values(tourismStatuses)) {
      for (const value of values) expect(getTourismStatusLabel(value)).not.toBe(value);
    }
    expect(getTourismStatusLabel("future_status")).toBe("future_status");
  });

  it("parses resource pagination and raw guide notification arrays", () => {
    const guide = { id: 1, name: "Guide", tourism_status: "approved", is_active: true };
    expect(laravelPaginationSchema(tourismGuideSchema).safeParse({ data: [guide], links: {}, meta: { current_page: 1, last_page: 1, per_page: 15, total: 1 } }).success).toBe(true);
    expect(guideNotificationSchema.array().safeParse([{ id: 1, type: "tourism_booking", title: "Booking", created_at: null, read_at: null }]).success).toBe(true);
  });

  it.each([401, 403, 404, 409, 422, 429, 500])("maps HTTP %i without a generic conflict error", (status) => {
    const error = mapTourismError(status, status === 422 ? { errors: { name: ["Required"] } } : {});
    expect(error.status).toBe(status);
    if (status === 422) expect(error.fieldErrors).toBeUndefined();
  });

  it("keeps Arabic errors and does not expose English backend messages", () => {
    expect(mapTourismError(409, { message: "تغيرت حالة السجل." }).message).toBe("تغيرت حالة السجل.");
    expect(mapTourismError(409, { message: "Only pending records can be approved." }).message).not.toMatch(/[A-Za-z]/);
    expect(mapTourismError(422, { errors: { name: ["الاسم مطلوب."] } }).fieldErrors?.name).toEqual(["الاسم مطلوب."]);
  });
});
