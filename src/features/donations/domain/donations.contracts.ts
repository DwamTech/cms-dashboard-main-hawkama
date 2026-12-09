import { z } from "zod";

// Unsafe JSON numbers have already lost precision: reject rather than round.
export const minorUnitsSchema = z
  .union([
    z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    z.string().regex(/^(0|[1-9]\d*)$/),
  ])
  .transform(String);
export const projectStatuses = {
  draft: "مسودة",
  published: "منشور",
  paused: "متوقف مؤقتاً",
  closed: "مغلق",
  archived: "مؤرشف",
} as const;
export const projectSchema = z.object({
  id: z.number().int().positive(),
  reference: z.string(),
  title: z.string(),
  category: z
    .object({
      id: z.number().nullable(),
      name: z.string().nullable(),
      slug: z.string().nullable(),
    })
    .nullable()
    .transform((value) => value ?? { id: null, name: null, slug: null }),
  country_code: z.string().nullable(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  status: z.enum(["draft", "published", "paused", "closed", "archived"]),
  target_amount_minor: minorUnitsSchema,
  collected_amount_minor: minorUnitsSchema,
  progress_percent: z.number().finite().nonnegative(),
  acceptance_starts_at: z.string().nullable(),
  acceptance_ends_at: z.string().nullable(),
});
export const projectPageSchema = z.object({
  data: projectSchema.array(),
  meta: z.object({
    current_page: z.number().int().positive(),
    last_page: z.number().int().positive(),
    per_page: z.number().int().positive(),
    total: z.number().int().nonnegative(),
  }),
});
export type ProjectPage = z.infer<typeof projectPageSchema>;
const count = z.number().int().nonnegative();
export const overviewSchema = z.object({
  data: z.object({
    total: count,
    lifecycle: z.object({
      draft: count,
      published: count,
      paused: count,
      closed: count,
      archived: count,
    }),
    campaigns: z.object({
      active: count,
      funded: count,
      expired: count,
      closed: count,
      upcoming: count,
      reserved: count,
      unavailable: count,
    }),
  }),
});
export type DonationsSummary = z.infer<typeof overviewSchema>;
export type ProjectQuery = {
  page?: number;
  per_page?: number;
  status?: keyof typeof projectStatuses;
  country_code?: string;
  donation_project_category_id?: number;
};
