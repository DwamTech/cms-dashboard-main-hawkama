export type TourWorkflowData = {
  status: string;
  association_price?: number | null;
  commission_status?: string | null;
  proposed_percentage?: number | null;
  is_ready_for_booking?: boolean;
};

export function tourNextAction(tour: TourWorkflowData, role: "admin" | "guide"): string {
  if (tour.status === "inactive") return role === "admin" ? "راجع الجولة غير النشطة وسبب الرفض" : "الجولة غير نشطة؛ راجع الملاحظات مع الإدارة";
  if (tour.status === "active") return tour.is_ready_for_booking ? "نشطة وجاهزة للحجز" : "الجولة نشطة؛ أضف موعدًا متاحًا للحجز";
  if (tour.association_price == null) return role === "admin" ? "تحديد سعر الجمعية" : "بانتظار تحديد السعر من الإدارة";
  if (!tour.commission_status) return role === "guide" ? "يمكنك الآن اقتراح العمولة" : "بانتظار اقتراح العمولة من المرشد";
  if (tour.commission_status === "pending") return role === "admin" ? "مراجعة العمولة" : "العمولة قيد مراجعة الإدارة";
  if (tour.commission_status === "rejected") return role === "guide" ? "تقديم اقتراح عمولة جديد" : "بانتظار اقتراح عمولة جديد";
  if (tour.status === "pending_approval") return role === "admin" ? "اعتماد الجولة أو رفضها" : "بانتظار اعتماد الجولة من الإدارة";
  return role === "admin" ? "مراجعة حالة الجولة" : "راجع حالة الجولة مع الإدارة";
}

export function tourWorkflow(tour: TourWorkflowData) {
  const done = [true, tour.association_price != null, Boolean(tour.commission_status), tour.commission_status === "approved", tour.status === "active", Boolean(tour.is_ready_for_booking)];
  return ["إنشاء الجولة", "تحديد سعر الجمعية", "اقتراح العمولة", "اعتماد العمولة", "اعتماد الجولة", "جاهزة للحجز"].map((label, index) => ({ label, state: done[index] ? "done" : done.slice(0, index).every(Boolean) ? "current" : "waiting" }));
}
