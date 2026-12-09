import { z } from "zod";

/** Contracts of the management reports API (GET /admin/insights). */
export const kpiSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.number().nullable(),
  previous: z.number().nullable(),
  change: z.number().nullable(),
  unit: z.string(),
  better: z.enum(["up", "down", "neutral"]),
  hint: z.string().nullable(),
});
export type Kpi = z.infer<typeof kpiSchema>;

export const distRowSchema = z.object({
  key: z.string().optional(),
  label: z.string(),
  count: z.number(),
  percent: z.number().nullable().optional(),
});
export type DistRow = z.infer<typeof distRowSchema>;

export const trendSchema = z.object({
  buckets: z.array(z.string()),
  series: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      values: z.array(z.number().nullable()),
    }),
  ),
});
export type Trend = z.infer<typeof trendSchema>;

const attentionSchema = z.object({
  level: z.enum(["warning", "danger"]),
  text: z.string(),
  domain: z.string().optional(),
  domain_label: z.string().optional(),
});
export type Attention = z.infer<typeof attentionSchema>;

export const requirementStatuses = [
  "published",
  "available",
  "in_progress",
  "missing",
  "not_applicable",
] as const;
export type RequirementStatus = (typeof requirementStatuses)[number];
export const requirementStatusLabels: Record<RequirementStatus, string> = {
  published: "متوفر ومنشور",
  available: "متوفر غير منشور",
  in_progress: "قيد الإعداد",
  missing: "غير متوفر",
  not_applicable: "لا ينطبق",
};

export const requirementSchema = z.object({
  id: z.number(),
  title: z.string(),
  category: z.string().nullable(),
  status: z.enum(requirementStatuses),
  status_label: z.string(),
  evidence_url: z.string().nullable(),
  owner: z.string().nullable(),
  last_reviewed_at: z.string().nullable(),
  next_review_at: z.string().nullable(),
  review_overdue: z.boolean(),
  notes: z.string().nullable(),
  sort_order: z.number(),
});
export type Requirement = z.infer<typeof requirementSchema>;

const base = {
  key: z.string(),
  label: z.string(),
  kpis: z.array(kpiSchema),
  highlights: z.array(z.string()).default([]),
  attention: z.array(attentionSchema).default([]),
  notes: z.array(z.string()).default([]),
};

const kindRow = z.object({
  key: z.string(),
  label: z.string(),
  received: z.number(),
  decided: z.number(),
  completed: z.number(),
  rejected: z.number(),
  backlog: z.number(),
  amount: z.number(),
  average_days: z.number().nullable(),
});
const typeRow = z.object({
  key: z.string(),
  label: z.string(),
  received: z.number(),
  previous: z.number().nullable(),
  decided: z.number(),
  resolved: z.number(),
  backlog: z.number(),
  average_days: z.number().nullable(),
});

export const domainSchemas = {
  support: z.object({
    ...base,
    kinds: z.array(kindRow),
    status_distribution: z.array(distRowSchema),
    trend: trendSchema,
    aging: z.array(distRowSchema),
    top_support_types: z.array(distRowSchema),
    top_cities: z.array(distRowSchema),
    top_project_types: z.array(distRowSchema),
    median_days: z.number().nullable(),
  }),
  feedback: z.object({
    ...base,
    types: z.array(typeRow),
    status_distribution: z.array(distRowSchema),
    categories: z.array(distRowSchema),
    trend: trendSchema,
    aging: z.array(distRowSchema),
    median_days: z.number().nullable(),
  }),
  satisfaction: z.object({
    ...base,
    distribution: z.array(distRowSchema),
    trend: trendSchema,
  }),
  governance: z.object({
    ...base,
    status_distribution: z.array(distRowSchema),
    categories: z.array(
      z.object({
        label: z.string(),
        total: z.number(),
        published: z.number(),
        percent: z.number().nullable(),
      }),
    ),
    pages: z.object({
      total: z.number(),
      published: z.number(),
      documents: z.number(),
      updated_in_period: z.number(),
      last_updated: z.string().nullable(),
    }),
    audit_events: z.number(),
    requirements: z.array(requirementSchema),
    overdue: z.array(requirementSchema),
    upcoming: z.array(requirementSchema),
  }),
  content: z.object({
    ...base,
    sections: z.array(distRowSchema),
    top: z.array(distRowSchema),
    trend: trendSchema,
  }),
} as const;

export const domainKeys = [
  "support",
  "feedback",
  "satisfaction",
  "governance",
  "content",
] as const;
export type DomainKey = (typeof domainKeys)[number];
export type DomainData<K extends DomainKey> = z.infer<
  (typeof domainSchemas)[K]
>;

const periodSchema = z.object({
  date_from: z.string(),
  date_to: z.string(),
  days: z.number(),
  bucket: z.enum(["day", "week", "month"]),
  timezone: z.string(),
  timezone_label: z.string().optional(),
});

export const insightsSettingsSchema = z.object({
  support_target_days: z.number(),
  feedback_target_days: z.number(),
  satisfaction_target: z.number(),
});
export type InsightsSettings = z.infer<typeof insightsSettingsSchema>;

export const insightsSchema = z.object({
  data: z.object({
    period: periodSchema,
    previous: periodSchema.nullable(),
    enabled: z.array(z.object({ key: z.enum(domainKeys), label: z.string() })),
    domains: z.object({
      support: domainSchemas.support.optional(),
      feedback: domainSchemas.feedback.optional(),
      satisfaction: domainSchemas.satisfaction.optional(),
      governance: domainSchemas.governance.optional(),
      content: domainSchemas.content.optional(),
    }),
    attention: z.array(attentionSchema),
    settings: insightsSettingsSchema,
    generated_at: z.string(),
  }),
});
export type Insights = z.infer<typeof insightsSchema>["data"];
