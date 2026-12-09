import { Node } from "@tiptap/core";
import { z } from "zod";

export const editorImageScopes = {
  articles: "/admin/articles/editor-images",
  activities: "/admin/activity-articles/editor-images",
  pages: "/admin/pages/editor-images",
  scientificLibrary: "/admin/scientific-library/editor-images",
  hadithDiscussions: "/admin/hadith-discussions/editor-images",
} as const;

export type EditorImageScope = keyof typeof editorImageScopes;

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
export const editorImageAccept = imageTypes.join(",");
export const editorImageMaxBytes = 5 * 1024 * 1024;

function isEditorImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      /\/storage\/editor-images\/[0-9a-f]{32}\.webp$/u.test(url.pathname)
    );
  } catch {
    return false;
  }
}

export const editorImageResponse = z.object({
  data: z.object({
    url: z.string().refine(isEditorImageUrl),
    width: z.number().int().min(1).max(4000),
    height: z.number().int().min(1).max(4000),
  }),
});

export function clipboardImage(clipboard: DataTransfer): File | undefined {
  return (
    Array.from(clipboard.files).find((file) =>
      file.type.startsWith("image/"),
    ) ??
    Array.from(clipboard.items)
      .find((item) => item.kind === "file" && item.type.startsWith("image/"))
      ?.getAsFile() ??
    undefined
  );
}

export function validateEditorImage(file: File): string | undefined {
  if (!imageTypes.includes(file.type))
    return "اختر صورة من نوع PNG أو JPEG أو WebP.";
  if (file.size > editorImageMaxBytes)
    return "الحد الأقصى لحجم الصورة ٥ ميغابايت.";
}

export const EditorImage = Node.create({
  name: "editorImage",
  inline: true,
  group: "inline",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
      width: { default: null },
      height: { default: null },
    };
  },
  parseHTML() {
    return [
      {
        tag: "img[src]",
        getAttrs: (node) =>
          isEditorImageUrl(node.getAttribute("src") ?? "") ? null : false,
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ["img", HTMLAttributes];
  },
});
