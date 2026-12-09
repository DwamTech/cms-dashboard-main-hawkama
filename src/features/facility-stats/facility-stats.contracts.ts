import { z } from "zod";

/** The four counters of the public «إحصائيات الوقف» section (same order as the site). */
export const facilityStatFields = [
  {
    key: "partnerships",
    label: "الشراكات",
    caption: "عدد الجهات التي نتعاون معها",
    example: "16",
  },
  {
    key: "publications",
    label: "الإصدارات",
    caption: "عدد الإصدارات والمطبوعات المنشورة",
    example: "65",
  },
  {
    key: "institutions",
    label: "المؤسسات",
    caption: "عدد المؤسسات المستفيدة",
    example: "13",
  },
  {
    key: "individuals",
    label: "الأفراد",
    caption: "عدد الأفراد المستفيدين",
    example: "221",
  },
] as const;

export type FacilityStatKey = (typeof facilityStatFields)[number]["key"];

export const facilityStatsSchema = z.object({
  partnerships: z.number().int().nonnegative(),
  publications: z.number().int().nonnegative(),
  institutions: z.number().int().nonnegative(),
  individuals: z.number().int().nonnegative(),
});
export type FacilityStats = z.infer<typeof facilityStatsSchema>;

/** Numbers as typed (Arabic digits, spaces and separators are fine); the backend cleans them. */
export const facilityStatsInputSchema = z.strictObject({
  partnerships: z.string().max(20),
  publications: z.string().max(20),
  institutions: z.string().max(20),
  individuals: z.string().max(20),
});
export type FacilityStatsInput = z.infer<typeof facilityStatsInputSchema>;

export const facilityStatsResponseSchema = z.object({
  data: facilityStatsSchema,
  message: z.string().optional(),
});
