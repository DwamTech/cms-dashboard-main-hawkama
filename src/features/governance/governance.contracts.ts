import { z } from "zod";

export const governanceTypes = [
  "regulations",
  "financial-reports",
  "annual-reports",
] as const;
export type GovernanceType = (typeof governanceTypes)[number];
export const governanceLabels: Record<GovernanceType, string> = {
  regulations: "السياسات واللوائح",
  "financial-reports": "التقارير المالية",
  "annual-reports": "التقارير السنوية",
};
export function isGovernanceType(value: string): value is GovernanceType {
  return governanceTypes.some((type) => type === value);
}
export const governanceDocumentSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  description: z.string().nullable(),
  governance_type: z.enum(governanceTypes),
  is_published: z.boolean(),
  published_at: z.string(),
  report_year: z.number().int().nullable(),
  sort_order: z.number().int(),
  file_type: z.string().nullable(),
  file_size: z.number().int(),
  file_url: z.string(),
  download_url: z.string(),
});
export type GovernanceDocument = z.infer<typeof governanceDocumentSchema>;
export const governancePageSchema = z.object({
  data: z.array(governanceDocumentSchema),
  total: z.number().int(),
  current_page: z.number().int(),
  last_page: z.number().int(),
  per_page: z.number().int(),
});
export type GovernancePage = z.infer<typeof governancePageSchema>;

// Pure resolver; its inputs are supplied from trusted server environment only.
export function governanceFlags(
  deployment?: string,
  enabled = false,
  legacy = true,
) {
  return {
    documents: deployment === "binqasim" && enabled,
    legacy: deployment === "binqasim" ? legacy : true,
  };
}
