import { describe, expect, it } from "vitest";

import {
  mediaTypeFromFileName,
  mediaTypeFromUrl,
  resolveVisualMediaType,
  videoEmbedUrl,
} from "./visuals.media";

describe("visual media kind resolution", () => {
  it("trusts the backend's media_type over any inference", () => {
    expect(
      resolveVisualMediaType({
        type: "link",
        media_type: "image",
        url: "https://www.youtube.com/watch?v=abc",
      }),
    ).toEqual({ mediaType: "image", source: "stored" });
  });

  it("resolves historical videos from their real source, whatever their thumbnail", () => {
    expect(
      resolveVisualMediaType({ type: "upload", file_path: "https://cms.test/storage/visuals/videos/a.mp4" }),
    ).toEqual({ mediaType: "video", source: "inferred" });
    expect(
      resolveVisualMediaType({ type: "upload", file_path: "https://cms.test/api/publication-media/11111111-1111-1111-1111-111111111111/file.webm" }),
    ).toEqual({ mediaType: "video", source: "inferred" });
    expect(
      resolveVisualMediaType({ type: "link", url: "https://youtu.be/abc123" }),
    ).toEqual({ mediaType: "video", source: "inferred" });
    expect(
      resolveVisualMediaType({ type: "link", url: "https://vimeo.com/123456" }).mediaType,
    ).toBe("video");
  });

  it("resolves images and keeps unprovable records ambiguous instead of guessing", () => {
    expect(
      resolveVisualMediaType({ type: "upload", file: "https://cms.test/storage/visuals/posters/p.jpg" }).mediaType,
    ).toBe("image");
    expect(resolveVisualMediaType({ type: "link", url: "https://example.com/p.PNG?x=1" }).mediaType).toBe("image");
    expect(resolveVisualMediaType({ type: "link", url: "https://drive.google.com/file/d/x/view" })).toEqual({
      mediaType: null,
      source: "ambiguous",
    });
    expect(resolveVisualMediaType({ type: "upload" })).toEqual({ mediaType: null, source: "ambiguous" });
    expect(mediaTypeFromUrl("https://notyoutube.com/watch")).toBeNull();
  });

  it("classifies selected files by extension", () => {
    expect(mediaTypeFromFileName("clip.MP4")).toBe("video");
    expect(mediaTypeFromFileName("poster.webp")).toBe("image");
    expect(mediaTypeFromFileName("notes.txt")).toBeNull();
  });

  it("builds embeds only for supported providers", () => {
    expect(videoEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")?.src).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    );
    expect(videoEmbedUrl("https://youtu.be/dQw4w9WgXcQ")?.src).toContain("/embed/dQw4w9WgXcQ");
    expect(videoEmbedUrl("https://vimeo.com/987654")?.src).toBe("https://player.vimeo.com/video/987654");
    expect(videoEmbedUrl("https://example.com/video.mp4")).toBeNull();
    expect(videoEmbedUrl("javascript:alert(1)")).toBeNull();
  });
});
