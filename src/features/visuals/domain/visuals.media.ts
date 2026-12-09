/**
 * Media kind of a Visual (video | image) and its resolution from API data.
 *
 * `Visual.type` ("upload" | "link") is only the SOURCE kind. The media kind is the backend's
 * `media_type`; for older backends / historical rows it is resolved from the record's real
 * source (file or URL), never from its thumbnail. Mirrors App\Support\VisualMediaType.
 */
export const visualMediaTypes = ["video", "image"] as const;
export type VisualMediaType = (typeof visualMediaTypes)[number];
export type VisualMediaTypeSource = "stored" | "inferred" | "ambiguous";

export const videoExtensions = [
  "mp4",
  "m4v",
  "mov",
  "webm",
  "avi",
  "mkv",
  "ogv",
  "3gp",
] as const;
export const imageExtensions = ["jpg", "jpeg", "png", "webp", "avif"] as const;
const videoHosts = [
  "youtube.com",
  "youtu.be",
  "youtube-nocookie.com",
  "vimeo.com",
  "dailymotion.com",
  "dai.ly",
];

/** Direct video upload limit: the original 200 MiB the module supported (matches the backend max:204800). Larger videos use an external link. */
export const maxSharedVideoUploadBytes = 200 * 1024 * 1024; // kept for compatibility; see visuals.capabilities.ts

export const visualMediaTypeLabels: Record<VisualMediaType, string> = {
  video: "فيديو",
  image: "صورة (معلّقة)",
};
/** Compact label for tables and badges. */
export const visualMediaTypeShortLabels: Record<VisualMediaType, string> = {
  video: "فيديو",
  image: "صورة / معلّقة",
};

export function isVisualMediaType(value: unknown): value is VisualMediaType {
  return value === "video" || value === "image";
}

function pathExtension(path: string): string | undefined {
  let pathname = path;
  try {
    pathname = new URL(path).pathname;
  } catch {
    pathname = path.split(/[?#]/)[0] ?? path;
  }
  const match = /\.([a-z0-9]+)$/i.exec(pathname);
  return match?.[1]?.toLowerCase();
}

function fromPath(path: string): VisualMediaType | null {
  const extension = pathExtension(path);
  if (extension !== undefined) {
    if ((videoExtensions as readonly string[]).includes(extension)) return "video";
    if ((imageExtensions as readonly string[]).includes(extension)) return "image";
  }
  const normalized = path.toLowerCase().replaceAll("\\", "/");
  if (normalized.includes("visuals/videos/")) return "video";
  if (normalized.includes("visuals/posters/")) return "image";
  return null;
}

export function mediaTypeFromUrl(url: string): VisualMediaType | null {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (videoHosts.some((item) => host === item || host.endsWith(`.${item}`)))
    return "video";
  const extension = pathExtension(url);
  if (extension !== undefined) {
    if ((videoExtensions as readonly string[]).includes(extension)) return "video";
    if ((imageExtensions as readonly string[]).includes(extension)) return "image";
  }
  return null;
}

type ResolvableVisual = {
  type: "upload" | "link";
  media_type?: string | null | undefined;
  file?: string | null | undefined;
  file_path?: string | null | undefined;
  url?: string | null | undefined;
};

export function resolveVisualMediaType(visual: ResolvableVisual): {
  mediaType: VisualMediaType | null;
  source: VisualMediaTypeSource;
} {
  if (isVisualMediaType(visual.media_type))
    return { mediaType: visual.media_type, source: "stored" };
  const inferred =
    visual.type === "upload"
      ? fromPath(visual.file_path ?? visual.file ?? "")
      : mediaTypeFromUrl(visual.url ?? "");
  return inferred === null
    ? { mediaType: null, source: "ambiguous" }
    : { mediaType: inferred, source: "inferred" };
}

/** Media kind a selected local file proves, from its extension. */
export function mediaTypeFromFileName(name: string): VisualMediaType | null {
  const extension = pathExtension(name);
  if (extension === undefined) return null;
  if ((videoExtensions as readonly string[]).includes(extension)) return "video";
  if ((imageExtensions as readonly string[]).includes(extension)) return "image";
  return null;
}

export type VideoEmbed = { kind: "embed"; src: string } | null;

/** Embeddable player URL for the providers the public sites already support. */
export function videoEmbedUrl(url: string): VideoEmbed {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase();
    let id: string | null = null;
    if (host === "youtu.be") id = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
    else if (host === "youtube.com" || host.endsWith(".youtube.com")) {
      if (parsed.pathname === "/watch") id = parsed.searchParams.get("v");
      else {
        const parts = parsed.pathname.split("/").filter(Boolean);
        if (["embed", "shorts", "live"].includes(parts[0] ?? "")) id = parts[1] ?? null;
      }
    }
    if (id !== null && /^[\w-]{11}$/.test(id))
      return { kind: "embed", src: `https://www.youtube-nocookie.com/embed/${id}` };
    if (host === "vimeo.com" || host.endsWith(".vimeo.com")) {
      const vimeoId = parsed.pathname.split("/").filter(Boolean).find((part) => /^\d+$/.test(part));
      if (vimeoId !== undefined)
        return { kind: "embed", src: `https://player.vimeo.com/video/${vimeoId}` };
    }
  } catch {
    return null;
  }
  return null;
}
