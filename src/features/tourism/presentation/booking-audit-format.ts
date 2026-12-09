import { formatTourismMoney } from "../domain/tourism-money";

const actionLabels: Record<string, string> = {
  booking_created: "تم إنشاء الحجز",
  booking_approved: "تم اعتماد الحجز",
  booking_rejected: "تم رفض الحجز",
};

const fieldLabels: Record<string, string> = {
  booking_number: "رقم الحجز",
  booking_type: "نوع الحجز",
  requested_seats: "عدد المقاعد المطلوبة",
  total_amount: "إجمالي الحجز",
  actor_id: "معرّف المسؤول",
  current_guide_id: "معرّف المرشد",
  previous_status: "الحالة السابقة",
  new_status: "الحالة الجديدة",
  released_seats: "المقاعد المتاحة مجددًا",
  reason: "سبب الرفض",
};

const fieldOrder = [
  "booking_number",
  "booking_type",
  "requested_seats",
  "total_amount",
  "previous_status",
  "new_status",
  "reason",
  "released_seats",
  "actor_id",
  "current_guide_id",
];

export function bookingAuditActionLabel(action: string) {
  return actionLabels[action] ?? action.replaceAll("_", " ");
}

export function bookingAuditFields(metadata: Record<string, unknown> | undefined) {
  if (!metadata) return [];

  return Object.entries(metadata)
    .sort(([first], [second]) => {
      const firstIndex = fieldOrder.indexOf(first);
      const secondIndex = fieldOrder.indexOf(second);
      return (firstIndex < 0 ? fieldOrder.length : firstIndex) -
        (secondIndex < 0 ? fieldOrder.length : secondIndex);
    })
    .map(([key, value]) => {
      let displayValue: string;
      if (key === "booking_type") {
        displayValue = value === "guide_direct" ? "جولة مباشرة مع مرشد" : value === "package" ? "باقة سياحية" : String(value ?? "—");
      } else if (key === "previous_status" || key === "new_status") {
        displayValue = value === "pending" ? "قيد المراجعة" : value === "confirmed" ? "مؤكد" : value === "rejected" ? "مرفوض" : String(value ?? "—");
      } else if (key === "total_amount") {
        const amount = Number(value);
        displayValue = value !== null && value !== "" && Number.isFinite(amount)
          ? formatTourismMoney(amount)
          : "—";
      } else {
        displayValue = value === null || value === undefined || value === "" ? "—" : String(value);
      }
      return { key, label: fieldLabels[key] ?? key.replaceAll("_", " "), value: displayValue };
    });
}
