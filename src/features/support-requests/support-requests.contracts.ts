import { withDisplayDigits } from "@/shared/lib/arabic-format";
import { z } from "zod";

export const supportRequestStatuses = [
  "pending",
  "waiting_for_documents",
  "documents_review",
  "completed",
  "rejected",
  "archived",
] as const;

/** Legacy raw statuses remain readable. New mutations use workflow status or a separate storage_action. */
export const supportRequestDeletedStatus = "deleted" as const;
export const supportRequestAllStatuses = [
  ...supportRequestStatuses,
  supportRequestDeletedStatus,
] as const;

export type SupportRequestStatus = (typeof supportRequestAllStatuses)[number];

export const supportRequestStatusLabels: Record<SupportRequestStatus, string> =
  {
    pending: "جديد",
    waiting_for_documents: "بانتظار مستندات",
    documents_review: "مراجعة المستندات",
    completed: "مكتمل",
    rejected: "مرفوض",
    archived: "مؤرشف",
    deleted: "محذوف",
  };

export const supportStorageStates = ["active", "archived", "trashed"] as const;
export type SupportStorageState = (typeof supportStorageStates)[number];
export const supportStorageLabels: Record<SupportStorageState, string> = {
  active: "نشط",
  archived: "مؤرشف",
  trashed: "في المحذوفات",
};
export const previousSupportRequestsSchema = z.object({
  state: z.enum(["ready", "identity_unavailable", "history_unavailable"]),
  items: z
    .array(
      z.object({
        id: z.number().int().positive(),
        request_number: z.string(),
        created_at: z.iso.datetime().nullable(),
        type: z.enum(["individual", "institutional"]),
        workflow_status: z
          .enum(supportRequestStatuses)
          .exclude(["archived"])
          .nullable(),
        storage_state: z.enum(supportStorageStates),
      }),
    )
    .max(10),
  page: z.number().int().positive().max(500),
  has_more: z.boolean(),
});

export function requestStorage(
  status: SupportRequestStatus,
  storage?: SupportStorageState,
): SupportStorageState {
  return (
    storage ??
    (status === "deleted"
      ? "trashed"
      : status === "archived"
        ? "archived"
        : "active")
  );
}
export const supportHistorySchema = z.object({
  id: z.number(),
  category: z.enum(["workflow", "storage"]),
  action: z.string(),
  from_status: z.string().nullable(),
  to_status: z.string().nullable(),
  from_storage: z.string().nullable(),
  to_storage: z.string(),
  created_at: z.string(),
});
export type SupportHistoryEvent = z.infer<typeof supportHistorySchema>;
const stateFields = {
  workflow_status: z
    .enum([
      "pending",
      "waiting_for_documents",
      "documents_review",
      "completed",
      "rejected",
    ])
    .nullable()
    .optional(),
  storage_state: z.enum(supportStorageStates).optional(),
  history: z.array(supportHistorySchema).optional(),
};

const nullableText = z.string().nullable();

export const supportRequestSummarySchema = z.object({
  ...stateFields,
  id: z.number().int().positive(),
  request_number: z.string(),
  full_name: z.string(),
  phone_number: nullableText,
  /** Returned by the Bin Qasim list; used only to pick the WhatsApp number. */
  whatsapp_number: nullableText.optional(),
  email: z.string().email().nullable(),
  city: z.string().nullable(),
  support_type: z.string().nullable(),
  amount_requested: z.coerce.number().nonnegative().nullable(),
  status: z.enum(supportRequestAllStatuses),
  created_at: nullableText,
  updated_at: nullableText,
  is_legacy_import: z.boolean().optional().default(false),
});

export const supportRequestFileSchema = z.object({
  field: z.enum([
    "identity_image_path",
    "additional_files_path",
    "academic_qualification_path",
    "cv_path",
    "recommendation_path",
    "closure_receipt_path",
    "project_report_path",
  ]),
  label: z.string(),
});

export const supportRequestDetailSchema = supportRequestSummarySchema.extend({
  gender: z.enum(["male", "female"]),
  national_id: nullableText,
  nationality: z.string(),
  region: nullableText,
  detailed_address: nullableText,
  housing_type: nullableText,
  housing_type_other: nullableText,
  birth_date: z.string().nullable(),
  identity_expiry_date: z.string().nullable(),
  whatsapp_number: nullableText,
  is_whatsapp_available: z.boolean().nullable(),
  scientific_activity: nullableText,
  scientific_activity_other: nullableText,
  workplace: nullableText,
  support_scope: z.enum(["full", "partial"]).nullable(),
  support_type_other: nullableText,
  has_income: z.boolean().nullable(),
  income_source: nullableText,
  income_sources: nullableText,
  total_household_income: z.coerce.number().nonnegative().nullable(),
  marital_status: z
    .enum(["single", "married", "divorced", "widowed"])
    .nullable(),
  family_members_count: z.number().int().nullable(),
  bank_account_iban: nullableText,
  bank_account_number: nullableText,
  bank_name: nullableText,
  additional_notes: nullableText,
  rejection_reason: nullableText,
  admin_response_message: nullableText,
  available_files: z.array(supportRequestFileSchema),
});

export const supportRequestPageSchema = z.object({
  current_page: z.number().int().positive(),
  data: z.array(supportRequestSummarySchema),
  last_page: z.number().int().positive(),
  per_page: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  from: z.number().int().nullable().optional(),
  to: z.number().int().nullable().optional(),
});

export const institutionalSupportRequestSummarySchema = z.object({
  ...stateFields,
  id: z.number().int().positive(),
  request_number: z.string(),
  institution_name: z.string(),
  phone_number: nullableText,
  whatsapp_number: nullableText.optional(),
  email: z.string().email().nullable(),
  city: z.string(),
  project_name: z.string(),
  amount_requested: z.coerce.number().nonnegative().nullable(),
  status: z.enum(supportRequestAllStatuses),
  created_at: nullableText,
  updated_at: nullableText,
  is_legacy_import: z.boolean().optional().default(false),
});

export const institutionalSupportRequestPageSchema = z.object({
  current_page: z.number().int().positive(),
  data: z.array(institutionalSupportRequestSummarySchema),
  last_page: z.number().int().positive(),
  per_page: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  from: z.number().int().nullable().optional(),
  to: z.number().int().nullable().optional(),
});

export const institutionalSupportRequestDetailSchema =
  institutionalSupportRequestSummarySchema.extend({
    license_number: z.string(),
    ceo_name: nullableText,
    ceo_mobile: nullableText,
    whatsapp_number: nullableText,
    activity_type: z.string(),
    activity_type_other: nullableText,
    project_type: z.string(),
    project_type_other: nullableText,
    project_manager_name: nullableText,
    project_manager_mobile: nullableText,
    goal_1: nullableText,
    goal_2: nullableText,
    goal_3: nullableText,
    goal_4: nullableText,
    other_goals: nullableText,
    beneficiaries: nullableText,
    beneficiaries_other: nullableText,
    project_cost: z.coerce.number().nonnegative(),
    project_outputs: nullableText,
    support_scope: z.enum(["full", "partial"]).nullable(),
    account_name: z.string(),
    bank_account_iban: z.string(),
    bank_name: z.string(),
    rejection_reason: nullableText,
    admin_response_message: nullableText,
    available_files: z
      .array(
        z.object({
          field: z.enum([
            "license_certificate_path",
            "support_letter_path",
            "project_file_path",
            "operational_plan_path",
            "bank_certificate_path",
            "closure_receipt_path",
            "project_report_path",
            "support_letter_response_path",
          ]),
          label: z.string(),
        }),
      )
      .optional()
      .default([]),
  });

export const institutionalSupportRequestUpdateResponseSchema = z
  .object({ data: institutionalSupportRequestDetailSchema })
  .transform((value) => value.data);

const calendarDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  }, "التاريخ غير صالح.");

export const supportRequestQuerySchema = z
  .object({
    date_from: calendarDate.optional(),
    date_to: calendarDate.optional(),
    status: z.enum(supportRequestAllStatuses).optional(),
    storage_state: z.enum([...supportStorageStates, "all"]).optional(),
    search: z.string().trim().max(255).optional(),
    page: z.coerce.number().int().min(1).default(1),
    per_page: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine(
    (value) =>
      !value.date_from || !value.date_to || value.date_from <= value.date_to,
    { path: ["date_to"], message: "الفترة الزمنية غير صالحة." },
  );

export const supportRequestUpdateSchema = z
  .object({
    status: z.enum(supportRequestAllStatuses).optional(),
    storage_action: z
      .enum(["archive", "unarchive", "trash", "restore"])
      .optional(),
    rejection_reason: z.string().trim().max(5000).nullable().optional(),
    admin_response_message: z.string().trim().max(5000).nullable().optional(),
  })
  .refine((value) => Boolean(value.status) !== Boolean(value.storage_action), {
    message: "اختر إجراء معالجة أو تخزين واحدًا.",
  })
  .refine(
    (value) =>
      !value.storage_action ||
      (value.rejection_reason === undefined &&
        value.admin_response_message === undefined),
    { message: "إجراء التخزين لا يغيّر قرار الطلب." },
  )
  .refine(
    (value) => value.status !== "rejected" || Boolean(value.rejection_reason),
    { path: ["rejection_reason"], message: "سبب الرفض مطلوب." },
  );

export type SupportRequestSummary = z.infer<typeof supportRequestSummarySchema>;
export type SupportRequestDetail = z.infer<typeof supportRequestDetailSchema>;
export type SupportRequestPage = z.infer<typeof supportRequestPageSchema>;
export type InstitutionalSupportRequestPage = z.infer<
  typeof institutionalSupportRequestPageSchema
>;
export type InstitutionalSupportRequestDetail = z.infer<
  typeof institutionalSupportRequestDetailSchema
>;
export type SupportRequestQuery = z.input<typeof supportRequestQuerySchema>;
export type SupportRequestUpdate = z.infer<typeof supportRequestUpdateSchema>;

export function normalizeSupportRequestQuery(
  value: Record<string, unknown>,
): z.output<typeof supportRequestQuerySchema> {
  const parsed = supportRequestQuerySchema.parse(value);
  if (parsed.status === "archived" || parsed.status === "deleted") {
    // Existing saved URLs are storage shortcuts; never display them as workflow decisions.
    const { status, ...query } = parsed;
    return {
      ...query,
      storage_state: status === "deleted" ? "trashed" : "archived",
    };
  }
  return parsed;
}

export function formatSupportRequestDate(
  value: string | null,
  timeZone?: string,
): string {
  if (!value) return "غير متوفر";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), {
    dateStyle: "medium",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(date);
}

export function formatSupportAmount(
  value: number | null,
  legacy = false,
  currency: string | null = "BHD",
): string {
  if (value === null) return "غير متوفر";
  // The legacy source has no verified currency. Keep its real numeric value.
  if (legacy || !currency)
    return new Intl.NumberFormat(withDisplayDigits("ar-EG"), {
      maximumFractionDigits: 2,
    }).format(value);
  return new Intl.NumberFormat(withDisplayDigits("ar-EG"), {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}
