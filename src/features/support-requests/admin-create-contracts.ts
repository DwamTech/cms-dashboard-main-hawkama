import { z } from "zod";

export const MAX_CREATION_BYTES = 100 * 1024 * 1024;
export const creationStatuses = [
  "pending",
  "waiting_for_documents",
  "documents_review",
  "completed",
  "rejected",
  "archived",
] as const;
export const creationResultSchema = z.object({
  id: z.number().int().positive(),
  kind: z.enum(["individual", "institutional"]),
  request_number: z.string().regex(/^\d{4,20}$/),
  status: z.enum([...creationStatuses, "deleted"]),
  mail_state: z.enum([
    "pending",
    "unavailable",
    "missing_recipient",
    "sending",
    "sent",
    "failed",
    "uncertain",
    "skipped_deleted",
  ]),
});
export const creationStepResultSchema = z.object({
  kind: z.enum(["individual", "institutional"]),
  step: z.enum(["identity", "contact", "support", "bank", "files"]),
  valid: z.literal(true),
});
export const creationFormSchema = z.object({
  kind: z.enum(["individual", "institutional"]),
  profile: z.enum(["generic", "binqasim"]),
  phone_hint: z.string().nullish(),
  sections: z.record(z.string(), z.string()),
  statuses: z.record(z.string(), z.string()),
  fields: z
    .array(
      z.object({
        name: z.string().regex(/^[a-z][a-z0-9_]*$/),
        label: z.string(),
        section: z.string(),
        type: z.enum([
          "text",
          "textarea",
          "file",
          "date",
          "number",
          "email",
          "tel",
          "select",
        ]),
        required: z.boolean(),
        integer: z.boolean(),
        min: z.number().nullable(),
        max: z.number().nullable(),
        accept: z.string().nullable(),
        pdf_max_kb: z.number().nullable(),
        options: z.record(z.string(), z.string()).nullable(),
        conditional: z
          .object({ field: z.string(), values: z.array(z.string()) })
          .nullable(),
      }),
    )
    .min(1),
});
export type CreationForm = z.infer<typeof creationFormSchema>;
export type CreationField = CreationForm["fields"][number];
export type CreationResult = z.infer<typeof creationResultSchema>;
export function fieldVisible(
  field: CreationField,
  values: Record<string, string>,
) {
  return (
    !field.conditional ||
    field.conditional.values.includes(values[field.conditional.field] ?? "")
  );
}
export function fieldRequired(
  field: CreationField,
  values: Record<string, string>,
) {
  return (
    field.required || Boolean(field.conditional && fieldVisible(field, values))
  );
}
export function creationUploadLimitError(files: Record<string, File>) {
  if (
    Object.values(files).reduce((sum, file) => sum + file.size, 0) >
    MAX_CREATION_BYTES
  )
    return "إجمالي المرفقات في الطلب الواحد لا يتجاوز 100 MB داخل لوحة الإدارة.";
}
