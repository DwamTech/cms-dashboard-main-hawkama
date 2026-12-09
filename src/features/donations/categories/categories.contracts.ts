import { z } from "zod";

const requiredText = z
  .string()
  .min(1, "هذا الحقل مطلوب.")
  .refine((value) => Array.from(value).length <= 255, "الحد الأقصى 255 حرفاً.")
  .refine((value) => value.trim().length > 0, "هذا الحقل مطلوب.");
export const categoryInputSchema = z.strictObject({
  name: requiredText,
  slug: requiredText,
  description: z.string().nullable().optional(),
  is_active: z.boolean().optional(),
});
export const categoryPatchSchema = categoryInputSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, "لا توجد تغييرات.");
export const categorySchema = z.object({
  id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  uuid: z.string(),
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
});
export const categoryPaginatorSchema = z.object({
  data: categorySchema.array(),
  current_page: z.number().int().positive(),
  last_page: z.number().int().positive(),
  per_page: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});
export type Category = z.infer<typeof categorySchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type CategoryPatch = z.infer<typeof categoryPatchSchema>;
export type CategoryPaginator = z.infer<typeof categoryPaginatorSchema>;
export function categoryQuery(
  raw: Record<string, string | string[] | undefined>,
) {
  const query: { page?: number; per_page?: number } = {};
  for (const key of ["page", "per_page"] as const) {
    const value = raw[key];
    if (
      typeof value === "string" &&
      /^[1-9]\d*$/.test(value) &&
      Number.isSafeInteger(Number(value))
    )
      query[key] =
        key === "per_page" ? Math.min(100, Number(value)) : Number(value);
  }
  return query;
}
