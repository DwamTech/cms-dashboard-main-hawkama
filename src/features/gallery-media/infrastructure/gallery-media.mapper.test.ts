import { describe, expect, it } from "vitest";
import { mapGalleryMediaItem } from "./gallery-media.mapper";
const base = {
  id: 1,
  type: "image" as const,
  original_name: "image.webp",
  mime_type: "image/webp",
  size: 12,
};
describe("gallery media mapper", () => {
  it("maps uploaded media to the authenticated dashboard proxy", () => {
    expect(
      mapGalleryMediaItem(
        { ...base, url: "https://cdn.example/image.webp" },
        "https://api.example/api",
    ).url,
    ).toBe("/api/gallery-media/1/file");
    expect(
      mapGalleryMediaItem(
        { ...base, path: "gallery/images/image.webp" },
        "https://api.example/api",
    ).url,
    ).toBe("/api/gallery-media/1/file");
  });
  it("safely maps missing URLs to null", () =>
    expect(mapGalleryMediaItem(base, "https://api.example").url).toBeNull());
});
