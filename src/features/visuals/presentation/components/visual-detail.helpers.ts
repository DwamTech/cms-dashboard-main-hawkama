import type { VisualDetail } from "../../domain/visuals.contracts";
import { resolveVisualMediaType, videoEmbedUrl } from "../../domain/visuals.media";

export type VisualDetailPreview =
  | { kind: "image"; src: string; external: boolean }
  | { kind: "video"; src: string; poster?: string; external: boolean }
  | { kind: "embed"; src: string; href: string }
  | { kind: "unavailable"; poster?: string; href?: string };

/** Preview by the record's real media kind. A video is never rendered as an <img>. */
export function getVisualDetailPreview(visual: VisualDetail): VisualDetailPreview {
  const { mediaType } = resolveVisualMediaType(visual);
  const source =
    visual.type === "upload" ? (visual.file ?? visual.file_path) : visual.url;
  const thumbnail = visual.thumbnail ?? undefined;
  // Only http(s) sources are ever rendered or linked.
  const hasSource =
    source !== undefined && source !== null && /^https?:\/\//i.test(source);

  if (mediaType === "video") {
    if (!hasSource)
      return { kind: "unavailable", ...(thumbnail ? { poster: thumbnail } : {}) };
    if (visual.type === "link") {
      const embed = videoEmbedUrl(source);
      if (embed !== null) return { kind: "embed", src: embed.src, href: source };
      // Unknown provider with no direct video file: link out instead of guessing a player.
      if (resolveVisualMediaType({ ...visual, media_type: null }).mediaType !== "video")
        return { kind: "unavailable", href: source, ...(thumbnail ? { poster: thumbnail } : {}) };
    }
    return {
      kind: "video",
      src: source,
      ...(thumbnail ? { poster: thumbnail } : {}),
      external: visual.type === "link",
    };
  }

  if (mediaType === "image" && hasSource)
    return { kind: "image", src: source, external: visual.type === "link" };

  // Ambiguous or missing source: show only what is certainly an image (the thumbnail).
  return thumbnail
    ? { kind: "image", src: thumbnail, external: false }
    : { kind: "unavailable" };
}
