import { describe, expect, it } from "vitest";

import { bookingAuditActionLabel, bookingAuditFields } from "./booking-audit-format";

describe("booking audit presentation", () => {
  it("translates the creation action and booking details into readable Arabic", () => {
    expect(bookingAuditActionLabel("booking_created")).toBe("تم إنشاء الحجز");
    expect(bookingAuditFields({
      booking_type: "guide_direct",
      total_amount: "420.00",
      booking_number: "TR-2026-8DADA8E8C3",
      requested_seats: 1,
    })).toEqual([
      { key: "booking_number", label: "رقم الحجز", value: "TR-2026-8DADA8E8C3" },
      { key: "booking_type", label: "نوع الحجز", value: "جولة مباشرة مع مرشد" },
      { key: "requested_seats", label: "عدد المقاعد المطلوبة", value: "1" },
      { key: "total_amount", label: "إجمالي الحجز", value: "420 ر.س" },
    ]);
  });

  it("translates review actions, statuses, and rejection reason", () => {
    expect(bookingAuditActionLabel("booking_approved")).toBe("تم اعتماد الحجز");
    expect(bookingAuditActionLabel("booking_rejected")).toBe("تم رفض الحجز");
    expect(bookingAuditFields({ previous_status: "pending", new_status: "rejected", reason: "الموعد غير مناسب" }))
      .toEqual([
        { key: "previous_status", label: "الحالة السابقة", value: "قيد المراجعة" },
        { key: "new_status", label: "الحالة الجديدة", value: "مرفوض" },
        { key: "reason", label: "سبب الرفض", value: "الموعد غير مناسب" },
      ]);
  });
});
