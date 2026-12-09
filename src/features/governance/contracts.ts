import { z } from "zod";

export const blockSchema = z.object({
  type: z.enum(["article", "image", "video", "book", "section-heading"]),
  title: z.string().nullable().optional(),
  body: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  caption: z.string().nullable().optional(),
  link: z.string().nullable().optional(),
  cover_url: z.string().nullable().optional(),
});
export const governancePageSchema = z.object({
  id: z.number(),
  title: z.string(),
  slug: z.string(),
  description: z.string().nullable().optional(),
  blocks: z.array(blockSchema),
  is_published: z.boolean(),
  sort_order: z.number(),
  parent_id: z.number().int().nullable().optional(),
  is_section: z.boolean().optional(),
});
export const pagesSchema = z.object({ data: z.array(governancePageSchema) });
export const pageSchema = z.object({ data: governancePageSchema });
export type GovernancePage = z.infer<typeof governancePageSchema>;
export type ContentBlock = z.infer<typeof blockSchema>;
export type PageValues = Omit<GovernancePage, "id" | "sort_order"> & {
  sort_order?: number | null;
};
export const contentTypeLabels = {
  "section-heading": "عنوان فاصل",
  article: "مقالة",
  video: "فيديو",
  image: "صورة",
  book: "كتاب أو وثيقة",
};
