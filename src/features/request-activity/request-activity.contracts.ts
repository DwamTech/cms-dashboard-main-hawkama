import { z } from "zod";
import { supportRequestAllStatuses } from "@/features/support-requests/support-requests.contracts";
import { feedbackStatuses } from "@/features/feedback/feedback.contracts";
export const requestCategories = [
  "individual",
  "institutional",
  "complaint",
  "suggestion",
] as const;
export type RequestCategory = (typeof requestCategories)[number];
export const categoryLabels: Record<RequestCategory, string> = {
  individual: "دعم الأفراد",
  institutional: "دعم المؤسسات",
  complaint: "الشكاوى",
  suggestion: "المقترحات",
};
export const categoryListHref = (category: RequestCategory) =>
  category === "individual" || category === "institutional"
    ? `/dashboard/support-requests/${category}`
    : `/dashboard/feedback?type=${category}`;
export const categoryDetailHref = (category: RequestCategory, id: number) =>
  category === "individual" || category === "institutional"
    ? `${categoryListHref(category)}/${id}`
    : `/dashboard/feedback/${id}`;
export const activityRecordSchema = z.object({
  id: z.number().int().positive(),
  request_number: z.string(),
  status: z.enum([...supportRequestAllStatuses, ...feedbackStatuses]),
  created_at: z.string().nullable(),
});
export const activityPageSchema = z.object({
  total: z.number().int().nonnegative(),
  data: z.array(activityRecordSchema),
});
const categorySchema = z.object({
  total: z.number().int().nonnegative(),
  new: z.number().int().nonnegative(),
  recent: z.array(activityRecordSchema).max(3),
});
export const requestActivitySchema = z.object({
  categories: z.partialRecord(z.enum(requestCategories), categorySchema),
  failed: z.array(z.enum(requestCategories)),
});
export type RequestActivity = z.infer<typeof requestActivitySchema>;
