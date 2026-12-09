import type { VisualListItem } from "../../domain/visuals.contracts";
import { resolveVisualMediaType } from "../../domain/visuals.media";

/**
 * Image to show in a list row, and the fallback label when it is unavailable.
 * A video's own file/URL is never used as an <img>; only its thumbnail is.
 */
export function visualListThumbnail(visual: VisualListItem): {
  src: string | null | undefined;
  fallbackLabel: string;
} {
  const kind = resolveVisualMediaType(visual).mediaType;
  if (kind === "video")
    return { src: visual.thumbnail, fallbackLabel: "▶ فيديو" };
  if (kind === "image")
    return {
      src:
        visual.type === "upload"
          ? (visual.file ?? visual.file_path ?? visual.thumbnail)
          : (visual.url ?? visual.thumbnail),
      fallbackLabel: "صورة",
    };
  return { src: visual.thumbnail, fallbackLabel: "؟" };
}
