import { z } from "zod";
import { resolveMediaUrl } from "@/core/media/resolve-media-url";
import { projectDetailSchema } from "../projects/projects.contracts";
export const mediaId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
export const imageMimes = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/avif",
];
export const videoMimes = [
  "video/mp4",
  "video/x-m4v",
  "video/quicktime",
  "video/webm",
  "video/ogg",
];
export function approvedType(type: string, mime: string | null | undefined) {
  return (
    type === "image" ? imageMimes : type === "video" ? videoMimes : []
  ).includes((mime ?? "").toLowerCase());
}
export function mediaPreviewUrl(
  item: { type: string; mime_type?: string | null; url?: string | null },
  backend: string | undefined,
) {
  if (
    !backend ||
    !approvedType(item.type, item.mime_type) ||
    !item.url ||
    /[\\\u0000-\u001f]/.test(item.url)
  )
    return null;
  // Only these fixed same-origin BFF routes may carry authenticated previews.
  if (
    /^\/api\/(?:gallery-media\/[1-9]\d*|donations\/projects\/[1-9]\d*\/media\/[1-9]\d*)\/file$/.test(
      item.url,
    )
  )
    return item.url;
  if (item.url.startsWith("/api/")) return null;
  const resolved = resolveMediaUrl(item.url, backend);
  if (!resolved) return null;
  const url = new URL(resolved);
  const adminFile =
    /^\/api\/admin\/donation-projects\/([1-9]\d*)\/media\/([1-9]\d*)\/file$/.exec(
      url.pathname,
    );
  if (
    adminFile &&
    url.origin === new URL(backend).origin &&
    !url.username &&
    !url.password &&
    !url.search &&
    !url.hash
  )
    return `/api/donations/projects/${adminFile[1]}/media/${adminFile[2]}/file`;
  if (
    url.pathname.startsWith("/api/") &&
    !/^\/api\/public\/donation-project-media\/[1-9]\d*\/file$/.test(
      url.pathname,
    )
  )
    return null;
  return url.origin === new URL(backend).origin &&
    !url.username &&
    !url.password &&
    !/\.(svg|html?)(?:$|\/)/i.test(url.pathname) &&
    !url.search &&
    !url.hash
    ? url.href
    : null;
}
export const attachmentSchema = z.object({
  id: mediaId,
  uuid: z.string(),
  type: z.enum(["image", "video"]),
  url: z.string().nullable(),
  mime_type: z.string().nullable(),
  caption: z.string().nullable(),
  sort_order: z.number().int().nonnegative(),
});
export type Attachment = z.infer<typeof attachmentSchema>;
export const attachmentResource = z.object({ data: attachmentSchema });
export const attachmentCollection = z.object({
  data: attachmentSchema.array(),
});
export const mediaSnapshotSchema = projectDetailSchema
  .pick({ id: true, title: true, reference: true })
  .extend({
    cover_image: attachmentSchema.nullable(),
    gallery_images: attachmentSchema.array(),
    videos: attachmentSchema.array(),
  });
export type MediaSnapshot = z.infer<typeof mediaSnapshotSchema>;
export const mediaSnapshotResource = z.object({ data: mediaSnapshotSchema });
export const attachSchema = z.strictObject({
  gallery_media_id: mediaId,
  role: z.enum(["cover", "gallery", "video"]),
  caption: z
    .string()
    .refine((value) => [...value].length <= 255, "الحد الأقصى 255 حرفاً.")
    .nullable()
    .optional(),
});
export type AttachInput = z.infer<typeof attachSchema>;
export const reorderSchema = z
  .strictObject({
    items: z
      .array(
        z.strictObject({
          id: mediaId,
          sort_order: z
            .number()
            .int()
            .nonnegative()
            .max(Number.MAX_SAFE_INTEGER),
        }),
      )
      .min(1),
  })
  .superRefine(({ items }, context) => {
    if (
      new Set(items.map((i) => i.id)).size !== items.length ||
      new Set(items.map((i) => i.sort_order)).size !== items.length
    )
      context.addIssue({
        code: "custom",
        path: ["items"],
        message: "يجب ألا تتكرر الصور أو مواضع الترتيب.",
      });
  });
export type ReorderInput = z.infer<typeof reorderSchema>;
export type GalleryChoice = {
  id: number;
  type: "image" | "video";
  original_name: string;
  mime_type: string;
  url: string | null;
};
export function projectImages(project: MediaSnapshot) {
  return [
    ...(project.cover_image ? [project.cover_image] : []),
    ...project.gallery_images,
  ];
}
export function validImageOrder(project: MediaSnapshot, input: ReorderInput) {
  const current = projectImages(project),
    ids = new Set(current.map((i) => i.id));
  return (
    current.every((i) => i.type === "image") &&
    ids.size === current.length &&
    input.items.length === current.length &&
    input.items.every((i) => ids.has(i.id)) &&
    input.items.every((i) => i.sort_order < current.length) &&
    (!project.cover_image ||
      input.items.find((i) => i.id === project.cover_image!.id)?.sort_order ===
        0)
  );
}
