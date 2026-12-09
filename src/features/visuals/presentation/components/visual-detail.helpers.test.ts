import { describe, expect, it } from "vitest";

import { getVisualDetailPreview } from "./visual-detail.helpers";

describe("visual detail preview", () => {
  it("returns the uploaded poster image", () => {
    expect(
      getVisualDetailPreview({
        id: 1,
        title: "معلقة",
        type: "upload",
        file: "https://cdn.example.test/poster.jpg",
        thumbnail: "https://cdn.example.test/thumb.jpg",
      }),
    ).toEqual({
      kind: "image",
      src: "https://cdn.example.test/poster.jpg",
      external: false,
    });
  });

  it("returns unavailable for a missing uploaded poster", () => {
    const visual = { id: 1, title: "معلقة", type: "upload" as const };
    expect(getVisualDetailPreview(visual)).toEqual({
      kind: "unavailable",
    });
  });

  it("returns an external poster image", () => {
    expect(
      getVisualDetailPreview({
        id: 2,
        title: "رابط",
        type: "link",
        url: "https://example.test/poster.jpg",
      }),
    ).toEqual({
      kind: "image",
      src: "https://example.test/poster.jpg",
      external: true,
    });
  });

  it("previews an uploaded video as a video with its thumbnail as poster, not as an image", () => {
    expect(
      getVisualDetailPreview({
        id: 3,
        title: "فيديو",
        type: "upload",
        media_type: "video",
        file: "https://cdn.example.test/clip.mp4",
        thumbnail: "https://cdn.example.test/cover.jpg",
      }),
    ).toEqual({
      kind: "video",
      src: "https://cdn.example.test/clip.mp4",
      poster: "https://cdn.example.test/cover.jpg",
      external: false,
    });
  });

  it("recovers a legacy video (no media_type) from its source despite an image thumbnail", () => {
    expect(
      getVisualDetailPreview({
        id: 4,
        title: "قديم",
        type: "upload",
        file: "https://cdn.example.test/storage/visuals/videos/old.mp4",
        thumbnail: "https://cdn.example.test/cover.jpg",
      }).kind,
    ).toBe("video");
  });

  it("embeds supported providers and links out for unknown video hosts", () => {
    expect(
      getVisualDetailPreview({
        id: 5,
        title: "يوتيوب",
        type: "link",
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      }),
    ).toMatchObject({ kind: "embed", src: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ" });
    expect(
      getVisualDetailPreview({
        id: 6,
        title: "مضيف",
        type: "link",
        media_type: "video",
        url: "https://example.com/stream/1",
      }),
    ).toMatchObject({ kind: "unavailable", href: "https://example.com/stream/1" });
  });

  it("never renders a non-http(s) source", () => {
    expect(
      getVisualDetailPreview({ id: 7, title: "x", type: "link", media_type: "video", url: "javascript:alert(1)" }).kind,
    ).toBe("unavailable");
  });
});
