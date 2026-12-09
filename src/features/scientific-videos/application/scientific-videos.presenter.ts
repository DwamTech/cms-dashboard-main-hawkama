import type { ScientificVideoItem } from "../domain/scientific-videos";

export function presentScientificVideo(
  item: ScientificVideoItem,
): ScientificVideoItem {
  const thumbnailUrl = item.thumbnail_url
    ? `/api/scientific-videos/items/${encodeURIComponent(item.id)}/thumbnail`
    : null;
  if (item.source_type !== "file")
    return { ...item, thumbnail_url: thumbnailUrl };
  const localFileUrl = `/api/scientific-videos/items/${encodeURIComponent(item.id)}/file`;
  return {
    ...item,
    thumbnail_url: thumbnailUrl,
    admin_file_url: localFileUrl,
    source_url: localFileUrl,
    watch_url: localFileUrl,
  };
}
