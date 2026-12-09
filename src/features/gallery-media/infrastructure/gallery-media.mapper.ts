import type {
  GalleryMediaItem,
  GalleryMediaPaginator,
} from "../domain/gallery-media.contracts";

export function mapGalleryMediaItem(
  item: GalleryMediaItem,
  _backendUrl: string | undefined,
): GalleryMediaItem {
  const source = item.url?.trim() ? item.url : item.path;
  const url = source
    ? `/api/gallery-media/${encodeURIComponent(String(item.id))}/file`
    : null;
  return { ...item, url };
}
export function mapGalleryMediaPaginator(
  paginator: GalleryMediaPaginator,
  backendUrl: string | undefined,
): GalleryMediaPaginator {
  return {
    ...paginator,
    data: paginator.data.map((item) => mapGalleryMediaItem(item, backendUrl)),
  };
}
