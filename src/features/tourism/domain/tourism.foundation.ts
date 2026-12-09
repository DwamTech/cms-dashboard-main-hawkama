import { z } from "zod";

export const tourismStatuses = {
  guideApplication: ["new", "under_review", "needs_more_info", "accepted", "rejected", "archived"],
  guide: ["pending", "approved", "rejected", "inactive"],
  guideTour: ["draft", "pending_approval", "active", "inactive"],
  guideTourSlot: ["available", "closed", "completed"],
  commission: ["pending", "approved", "rejected"],
  package: ["draft", "awaiting_guides", "scheduling", "published", "completed", "archived"],
  packageAssignment: ["pending", "accepted", "rejected", "withdrawn", "replaced"],
  packageSlot: ["proposed", "approved", "rejected", "closed"],
  booking: ["pending", "confirmed", "rejected"],
  pastTrip: ["draft", "published", "archived"],
} as const;

type StatusGroup = keyof typeof tourismStatuses;
export type TourismStatus = (typeof tourismStatuses)[StatusGroup][number];

export const tourismStatusLabels: Record<TourismStatus, string> = {
  new: "جديد", under_review: "قيد المراجعة", needs_more_info: "يحتاج معلومات إضافية", accepted: "مقبول", rejected: "مرفوض", archived: "مؤرشف",
  pending: "بانتظار المراجعة", approved: "معتمد", inactive: "غير نشط",
  draft: "مسودة", pending_approval: "بانتظار الاعتماد", active: "نشط",
  available: "متاح", closed: "مغلق", completed: "مكتمل",
  awaiting_guides: "بانتظار المرشدين", scheduling: "قيد الجدولة", published: "منشور",
  withdrawn: "منسحب", replaced: "تم الاستبدال", proposed: "مقترح", confirmed: "مؤكد",
};

export function getTourismStatusLabel(status: string): string {
  return tourismStatusLabels[status as TourismStatus] ?? status;
}

const id = z.coerce.number().int().positive();
const nullableText = z.string().nullable().optional().default(null);
const timestamp = nullableText;
const status = <T extends readonly [string, ...string[]]>(values: T) => z.enum(values);

export const tourismGuideSchema = z.object({ id, name: z.string(), title: z.string().optional().default(""), tourism_status: status(tourismStatuses.guide), is_active: z.boolean(), user_id: id.nullable().optional().default(null), slug: z.string().optional().default("") }).passthrough();
export const guideApplicationSummarySchema = z.object({ id, reference: z.string().optional().default(""), status: status(tourismStatuses.guideApplication), full_name: z.string().optional().default(""), email: nullableText, created_at: timestamp }).passthrough();
export const guideTourSchema = z.object({ id, guide_id: id.optional(), title: z.string(), description: nullableText, location: nullableText, capacity: z.coerce.number().int().nonnegative(), association_price: z.coerce.number().nullable().optional().default(null), rejection_reason: z.string().nullable().optional(), status: status(tourismStatuses.guideTour), created_at: timestamp, updated_at: timestamp }).passthrough();
export const guideTourSlotSchema = z.object({ id, guide_tour_id: id, guide_id: id.optional(), date: z.string(), starts_at: z.string(), ends_at: z.string(), capacity: z.coerce.number().int().nonnegative(), booked_seats: z.coerce.number().int().nonnegative(), status: status(tourismStatuses.guideTourSlot) }).passthrough();
export const guideWeeklyAvailabilitySchema = z.object({ id, guide_id: id.optional(), weekday: z.coerce.number().int().min(0).max(6), start_time: z.string(), end_time: z.string(), is_active: z.boolean() }).passthrough();
export const guideTourCommissionSchema = z.object({ id, guide_tour_id: id, guide_id: id.optional(), proposed_percentage: z.coerce.number(), status: status(tourismStatuses.commission), approved_at: timestamp, rejected_at: timestamp }).passthrough();
export const tourPackageSchema = z.object({ id, name: z.string(), starts_on: z.string(), ends_on: z.string(), adult_price: z.coerce.number(), child_price: z.coerce.number(), status: status(tourismStatuses.package), created_at: timestamp, updated_at: timestamp }).passthrough();
export const tourPackageAssignmentSchema = z.object({ id, package_id: id, guide_id: id, status: status(tourismStatuses.packageAssignment), invited_at: timestamp, responded_at: timestamp, guide_note: nullableText }).passthrough();
export const tourPackageSlotSchema = z.object({ id, package_id: id, guide_assignment_id: id, guide_id: id, starts_at: z.string(), ends_at: z.string(), capacity: z.coerce.number().int().nonnegative(), booked_seats: z.coerce.number().int().nonnegative(), status: status(tourismStatuses.packageSlot), replacement_required: z.boolean().optional().default(false) }).passthrough();
export const tourBookingSchema = z.object({ id: id.optional(), booking_number: z.string(), booking_type: z.string(), status: status(tourismStatuses.booking), package_slot_id: id.nullable().optional().default(null), guide_slot_id: id.nullable().optional().default(null), adults_count: z.coerce.number().int().nonnegative().optional(), children_count: z.coerce.number().int().nonnegative().optional(), total_amount: z.coerce.number().nullable().optional().default(null), booked_at: timestamp }).passthrough();
export const tourismPastTripSchema = z.object({ id, title: z.string(), status: status(tourismStatuses.pastTrip).optional(), description: nullableText, published_at: timestamp, created_at: timestamp }).passthrough();
export const tourismPastTripMediaSchema = z.object({ id, past_trip_id: id, path: z.string(), type: z.string(), created_at: timestamp }).passthrough();
export const tourismAuditLogSchema = z.object({ id, action: z.string(), actor_id: id.nullable().optional().default(null), created_at: timestamp, metadata: z.record(z.string(), z.unknown()).nullable().optional().default(null) }).passthrough();
export const guideNotificationSchema = z.object({ id, type: z.string(), title: z.string(), created_at: timestamp, read_at: timestamp, data: z.record(z.string(), z.unknown()).optional().default({}) }).passthrough();

export const laravelResourceSchema = <T extends z.ZodType>(resource: T) => z.object({ data: resource }).passthrough();
export const laravelCollectionSchema = <T extends z.ZodType>(resource: T) => z.object({ data: z.array(resource) }).passthrough();
export const laravelPaginationSchema = <T extends z.ZodType>(resource: T) => z.object({ data: z.array(resource), links: z.record(z.string(), z.unknown()), meta: z.object({ current_page: z.coerce.number().int().positive(), last_page: z.coerce.number().int().positive(), per_page: z.coerce.number().int().positive(), total: z.coerce.number().int().nonnegative() }).passthrough() }).passthrough();

export type TourismApiError = { status: number; message: string; fieldErrors?: Record<string, string[]>; code?: string };
const hasArabic = (value: unknown): value is string => typeof value === "string" && /[\u0600-\u06ff]/u.test(value);
export function getTourismFieldErrors(value: unknown): Record<string, string[]> | undefined {
  if (typeof value !== "object" || value === null || !("errors" in value)) return undefined;
  const errors = (value as { errors: unknown }).errors;
  if (typeof errors !== "object" || errors === null || Array.isArray(errors)) return undefined;
  const result: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(errors)) {
    if (!Array.isArray(messages)) continue;
    const arabicMessages = messages.filter(hasArabic);
    if (arabicMessages.length) result[key] = arabicMessages;
  }
  return Object.keys(result).length ? result : undefined;
}
export function mapTourismError(statusCode: number, payload: unknown): TourismApiError {
  const backendMessage = typeof payload === "object" && payload !== null && "message" in payload ? (payload as { message: unknown }).message : null;
  const message = hasArabic(backendMessage) ? backendMessage : statusCode === 401 ? "انتهت الجلسة أو يلزم تسجيل الدخول." : statusCode === 403 ? "لا تملك صلاحية هذا الإجراء." : statusCode === 404 ? "المورد غير متاح." : statusCode === 409 ? "تعذر تنفيذ الإجراء بسبب تغير الحالة." : statusCode === 429 ? "تم تجاوز الحد المسموح للطلبات." : statusCode >= 500 ? "حدث خطأ غير متوقع." : "تعذر تنفيذ الطلب.";
  const fieldErrors = getTourismFieldErrors(payload);
  return { status: statusCode, message, ...(fieldErrors ? { fieldErrors } : {}) };
}
