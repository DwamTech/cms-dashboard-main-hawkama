import { describe, expect, it } from "vitest";

import { visualListThumbnail } from "./visual-list.helpers";

describe("visual list thumbnails", () => {
  it("never renders a video file as an image (the Mubtakiron regression)", () => {
    expect(
      visualListThumbnail({ id: 1, title: "v", type: "upload", file: "https://cms.test/storage/visuals/videos/a.mp4" }),
    ).toEqual({ src: undefined, fallbackLabel: "▶ فيديو" });
    expect(
      visualListThumbnail({
        id: 2,
        title: "v",
        type: "link",
        url: "https://www.youtube.com/watch?v=abc",
        thumbnail: "https://cms.test/t.jpg",
      }).src,
    ).toBe("https://cms.test/t.jpg");
  });

  it("uses the actual image for image visuals and no guess for ambiguous ones", () => {
    expect(
      visualListThumbnail({ id: 3, title: "p", type: "upload", file: "https://cms.test/p.jpg" }).src,
    ).toBe("https://cms.test/p.jpg");
    expect(
      visualListThumbnail({ id: 4, title: "?", type: "link", url: "https://example.com/page" }),
    ).toEqual({ src: undefined, fallbackLabel: "؟" });
  });
});
