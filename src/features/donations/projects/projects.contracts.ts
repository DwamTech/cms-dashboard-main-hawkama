import { z } from "zod";
import { projectSchema, minorUnitsSchema } from "../domain/donations.contracts";
import { projectCountryCodes } from "./projects.countries";
export const projectMediaSchema = z.object({
  uuid: z.string(),
  id: z.number().int().positive(),
  type: z.enum(["image", "video"]),
  url: z.string().nullable(),
  caption: z.string().nullable(),
  mime_type: z.string().nullable(),
  sort_order: z.number(),
});
export const projectDetailSchema = projectSchema.extend({
  public_state: z
    .enum([
      "active",
      "funded",
      "expired",
      "closed",
      "upcoming",
      "reserved",
      "unavailable",
    ])
    .optional(),
  accepts_donations: z.boolean().optional(),
  id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  category: z
    .object({
      id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).nullable(),
      name: z.string().nullable(),
      slug: z.string().nullable(),
    })
    .nullable()
    .transform((value) => value ?? { id: null, name: null, slug: null }),
  uuid: z.string(),
  short_description: z.string().nullable(),
  description: z.string().nullable(),
  beneficiary_count: z
    .number()
    .int()
    .nonnegative()
    .max(Number.MAX_SAFE_INTEGER)
    .nullable(),
  acceptance_starts_at: z.string().datetime({ offset: true }).nullable(),
  acceptance_ends_at: z.string().datetime({ offset: true }).nullable(),
  remaining_amount_minor: minorUnitsSchema,
  financial_status: z.string(),
  cover_image: projectMediaSchema.nullable(),
  gallery_images: projectMediaSchema.array(),
  videos: projectMediaSchema.array(),
});
export const projectResourceSchema = z.object({ data: projectDetailSchema });
// A newly inserted Eloquent model is not refreshed before the create resource.
// DB-default collection counters can therefore be null. Never invent zeroes:
// acknowledge content/target only; authorized detail GET supplies financial facts.
export const projectCreatedSchema = projectDetailSchema.omit({
  collected_amount_minor: true,
  remaining_amount_minor: true,
  progress_percent: true,
  financial_status: true,
});
export const projectCreatedResourceSchema = z.object({
  data: projectCreatedSchema,
});
export type ProjectCreated = z.infer<typeof projectCreatedSchema>;
export type ProjectDetail = z.infer<typeof projectDetailSchema>;
export const projectActions = [
  "publish",
  "pause",
  "resume",
  "close",
  "archive",
] as const;
export type ProjectAction = (typeof projectActions)[number];
export const actionLabels: Record<ProjectAction, string> = {
  publish: "نشر المشروع",
  pause: "إيقاف المشروع مؤقتاً",
  resume: "استئناف المشروع",
  close: "إغلاق المشروع",
  archive: "أرشفة المشروع",
};
export const actionStates = {
  publish: "published",
  pause: "paused",
  resume: "published",
  close: "closed",
  archive: "archived",
} as const;
export const stateActions: Record<
  ProjectDetail["status"],
  readonly ProjectAction[]
> = {
  draft: ["publish", "archive"],
  published: ["pause", "close"],
  paused: ["resume", "close"],
  closed: ["archive"],
  archived: [],
};
export function currencyPrecision(currency: string) {
  return ({ JPY: 0, KWD: 3, BHD: 3 } as Record<string, number>)[currency] ?? 2;
}
export function targetMinor(value: string, currency: string): bigint {
  const precision = currencyPrecision(currency);
  const fraction = precision ? `(?:\\.\\d{1,${precision}})?` : "";
  if (
    !new RegExp(`^(?:0|[1-9]\\d*)${fraction}$`).test(value) ||
    value.length > 32
  )
    throw new Error("أدخل مبلغاً موجباً بصيغة عشرية صحيحة للعملة المحددة.");
  const [whole = "", digits = ""] = value.split(".");
  if (whole.length > 16 || BigInt(whole) > BigInt("9223372036854775"))
    throw new Error("المبلغ يتجاوز الحد المدعوم.");
  const minor =
    BigInt(whole) * BigInt(10) ** BigInt(precision) +
    BigInt(digits.padEnd(precision, "0") || "0");
  if (minor < BigInt(1) || minor > BigInt("9223372036854775807"))
    throw new Error("المبلغ يتجاوز الحدود المدعومة.");
  return minor;
}
export function targetMajor(minor: string, currency: string) {
  const p = currencyPrecision(currency),
    padded = minor.padStart(p + 1, "0");
  return p ? `${padded.slice(0, -p)}.${padded.slice(-p)}` : padded;
}
const text = (max: number) =>
  z
    .string()
    .refine((value) => value.trim().length > 0, "هذا الحقل مطلوب.")
    .refine((value) => [...value].length <= max, `الحد الأقصى ${max} حرفاً.`);
const instant = z.string().datetime({ offset: true }).nullable().optional();
const baseWrite = z.strictObject({
  title: text(255).optional(),
  short_description: z
    .string()
    .refine((value) => [...value].length <= 255, "الحد الأقصى 255 حرفاً.")
    .nullable()
    .optional(),
  description: z.string().nullable().optional(),
  country_code: z
    .string()
    .refine(
      (value) => projectCountryCodes.has(value.toUpperCase()),
      "أدخل رمز دولة ISO صالحاً.",
    )
    .transform((value) => value.toUpperCase())
    .nullable()
    .optional(),
  beneficiary_count: z
    .number()
    .int()
    .nonnegative()
    .max(Number.MAX_SAFE_INTEGER)
    .nullable()
    .optional(),
  donation_project_category_id: z
    .number()
    .int()
    .positive()
    .max(Number.MAX_SAFE_INTEGER)
    .nullable()
    .optional(),
  target_amount: z.string().max(32).optional(),
  acceptance_starts_at: instant,
  acceptance_ends_at: instant,
});
export type ProjectPatch = z.infer<typeof baseWrite>;
export type ProjectCreate = ProjectPatch & {
  reference: string;
  title: string;
  target_amount: string;
};
export function projectWriteSchema(
  currency: string | undefined,
  create: boolean,
) {
  const schema = create
    ? baseWrite.extend({
        reference: text(64),
        title: text(255),
        target_amount: z.string().max(32),
      })
    : baseWrite;
  return schema.superRefine((value, context) => {
    if (value.target_amount !== undefined) {
      try {
        if (!currency)
          throw new Error("لم يتم تأكيد عملة المشاريع. تعذر قبول المبلغ.");
        targetMinor(value.target_amount, currency);
      } catch (error) {
        context.addIssue({
          code: "custom",
          path: ["target_amount"],
          message: (error as Error).message,
        });
      }
    }
    if (
      value.acceptance_ends_at &&
      (!value.acceptance_starts_at ||
        Date.parse(value.acceptance_ends_at) <=
          Date.parse(value.acceptance_starts_at))
    )
      context.addIssue({
        code: "custom",
        path: ["acceptance_ends_at"],
        message:
          "يجب أن تكون النهاية بعد البداية. أرسل التاريخين معاً عند تعديل المدة.",
      });
    if (!create && Object.keys(value).length === 0)
      context.addIssue({ code: "custom", message: "لا توجد تغييرات للحفظ." });
  });
}
