import { resolveMediaUrl } from "@/core/media/resolve-media-url";
import type { LibraryIndexSubmission } from "../domain/library-indexes.contracts";

export function presentLibraryIndexSubmission(
  item: LibraryIndexSubmission,
  backendApiUrl?: string,
): LibraryIndexSubmission {
  if (!backendApiUrl) return item;
  return {
    ...item,
    image_url: resolveMediaUrl(item.image_url, backendApiUrl) ?? null,
    ...(item.word_image_url === undefined
      ? {}
      : {
          word_image_url:
            resolveMediaUrl(item.word_image_url, backendApiUrl) ?? null,
        }),
  };
}
