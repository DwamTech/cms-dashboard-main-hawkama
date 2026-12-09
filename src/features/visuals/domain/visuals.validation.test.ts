import { describe, expect, it } from "vitest";

import {
  chunkedUploadCapabilities,
  directUploadCapabilities,
} from "./visuals.capabilities";
import {
  maxVideoBytes,
  maxThumbnailBytes,
  maxPosterBytes,
  parseVisualFormData,
  validateVisualInput,
} from "./visuals.validation";

function file(name: string, type: string, size: number): File {
  return { name, type, size } as File;
}

describe("visual input validation", () => {
  it("accepts a supported upload and a secure external link", () => {
    expect(
      validateVisualInput(
        {
          title: "معلقة",
          type: "upload",
          file: file("poster.jpg", "image/jpeg", 1024),
        },
        "create",
      ).valid,
    ).toBe(true);
    expect(
      validateVisualInput(
        { title: "رابط", type: "link", url: "https://example.com/poster.jpg" },
        "create",
      ).valid,
    ).toBe(true);
  });

  it("rejects a file/url conflict and invalid URL protocol", () => {
    const upload = validateVisualInput(
      {
        title: "معلقة",
        type: "upload",
        file: file("poster.jpg", "image/jpeg", 1024),
        url: "https://example.com",
      },
      "create",
    );
    const link = validateVisualInput(
      { title: "رابط", type: "link", url: "ftp://example.com" },
      "create",
    );
    expect(upload.fieldErrors.url).toBeTruthy();
    expect(link.fieldErrors.url).toBeTruthy();
  });

  it("reports only the required error when an upload file is missing", () => {
    const result = validateVisualInput(
      { title: "معلقة", type: "upload" },
      "create",
    );
    expect(result.fieldErrors.file).toEqual(["صورة المعلقة مطلوبة."]);
  });

  it("reports an unsupported MIME only when a file exists", () => {
    const result = validateVisualInput(
      {
        title: "معلقة",
        type: "upload",
        file: file("clip.txt", "text/plain", 1024),
      },
      "create",
    );
    expect(result.fieldErrors.file).toEqual(["نوع صورة المعلقة غير مدعوم."]);
  });

  it("reports an oversized poster without an unrelated type error", () => {
    const result = validateVisualInput(
      {
        title: "معلقة",
        type: "upload",
        file: file("poster.jpg", "image/jpeg", maxPosterBytes + 1),
      },
      "create",
    );
    expect(result.fieldErrors.file).toEqual(["حجم صورة المعلقة يتجاوز 1GB."]);
  });

  it("does not validate an optional thumbnail until one is selected", () => {
    const result = validateVisualInput(
      {
        title: "معلقة",
        type: "upload",
        file: file("poster.jpg", "image/jpeg", 1024),
      },
      "create",
    );
    expect(result.fieldErrors.thumbnail).toBeUndefined();
  });

  it("rejects invalid or oversized poster and thumbnail files", () => {
    const result = validateVisualInput(
      {
        title: "معلقة",
        type: "upload",
        file: file("clip.txt", "text/plain", maxPosterBytes + 1),
        thumbnail: file("cover.gif", "image/gif", maxThumbnailBytes + 1),
      },
      "create",
    );
    expect(result.fieldErrors.file).toHaveLength(2);
    expect(result.fieldErrors.thumbnail).toHaveLength(2);
  });

  it("allows an update without replacing existing upload media", () => {
    expect(
      validateVisualInput({ title: "عنوان محدث", type: "upload" }, "update")
        .valid,
    ).toBe(true);
  });

  it("rejects a spoofed MIME type even when its filename has an allowed extension", () => {
    const result = validateVisualInput(
      {
        title: "معلقة",
        type: "upload",
        file: file("poster.png", "text/plain", 1024),
        thumbnail: file("cover.png", "text/plain", 1024),
      },
      "create",
    );
    expect(result.fieldErrors.file).toBeTruthy();
    expect(result.fieldErrors.thumbnail).toBeTruthy();
  });

  it("rejects non-numeric ratings instead of silently omitting them", () => {
    const form = new FormData();
    form.set("title", "رابط");
    form.set("type", "link");
    form.set("url", "https://example.com/poster.jpg");
    form.set("rating", "not-a-number");
    expect(parseVisualFormData(form).fieldErrors?.rating).toBeTruthy();
  });

  it("returns field errors for an empty title and link URL", () => {
    const result = validateVisualInput({ title: "", type: "link" }, "create");
    expect(result.fieldErrors.title).toEqual(["العنوان مطلوب."]);
    expect(result.fieldErrors.url).toEqual(["رابط صورة المعلقة مطلوب."]);
  });

  describe("video visuals", () => {
    it("accepts an uploaded video or an external video link without any poster image", () => {
      expect(
        validateVisualInput(
          { title: "فيديو", type: "upload", media_type: "video", file: file("clip.mp4", "video/mp4", 1024) },
          "create",
        ).valid,
      ).toBe(true);
      expect(
        validateVisualInput(
          { title: "يوتيوب", type: "link", media_type: "video", url: "https://www.youtube.com/watch?v=abc" },
          "create",
        ).valid,
      ).toBe(true);
    });

    it("requires a video file/URL and rejects a poster image as the video source", () => {
      expect(
        validateVisualInput({ title: "فيديو", type: "upload", media_type: "video" }, "create").fieldErrors.file,
      ).toEqual(["ملف الفيديو مطلوب."]);
      expect(
        validateVisualInput({ title: "فيديو", type: "link", media_type: "video" }, "create").fieldErrors.url,
      ).toEqual(["رابط الفيديو مطلوب."]);
      expect(
        validateVisualInput(
          { title: "فيديو", type: "upload", media_type: "video", file: file("poster.jpg", "image/jpeg", 1024) },
          "create",
        ).fieldErrors.file,
      ).toEqual(["نوع ملف الفيديو غير مدعوم."]);
    });

    it("enforces the shared direct-upload limit and rejects an image URL for a video", () => {
      expect(
        validateVisualInput(
          { title: "فيديو", type: "upload", media_type: "video", file: file("clip.mp4", "video/mp4", maxVideoBytes + 1) },
          "create",
        ).fieldErrors.file?.[0],
      ).toContain("200MB");
      expect(
        validateVisualInput(
          { title: "فيديو", type: "link", media_type: "video", url: "https://example.com/poster.png" },
          "create",
        ).fieldErrors.url,
      ).toEqual(["هذا الرابط يشير إلى صورة وليس فيديو."]);
    });

    it("rejects a video file for an image visual and a YouTube URL for an image link", () => {
      expect(
        validateVisualInput(
          { title: "صورة", type: "upload", media_type: "image", file: file("clip.mp4", "video/mp4", 1024) },
          "create",
        ).fieldErrors.file,
      ).toEqual(["نوع صورة المعلقة غير مدعوم."]);
      expect(
        validateVisualInput(
          { title: "صورة", type: "link", media_type: "image", url: "https://youtu.be/abc" },
          "create",
        ).fieldErrors.url,
      ).toEqual(["هذا الرابط يشير إلى فيديو وليس صورة."]);
    });

    it("parses media_type from the form and rejects an unknown kind", () => {
      const form = new FormData();
      form.set("title", "فيديو");
      form.set("type", "link");
      form.set("media_type", "video");
      form.set("url", "https://youtu.be/abc");
      expect(parseVisualFormData(form).input?.media_type).toBe("video");
      form.set("media_type", "audio");
      expect(parseVisualFormData(form).fieldErrors?.media_type).toBeTruthy();
    });
  });

  describe("upload capabilities (do not change which media types exist)", () => {
    it("large-video capability allows 3 GiB videos and an optional title, still rejects larger files", () => {
      const caps = chunkedUploadCapabilities;
      const base = { type: "upload" as const, media_type: "video" as const };
      expect(
        validateVisualInput({ ...base, title: "", file: file("clip.mp4", "video/mp4", 2 * 1024 ** 3) }, "create", caps).valid,
      ).toBe(true);
      expect(
        validateVisualInput({ ...base, title: "", file: file("clip.mp4", "video/mp4", 3 * 1024 ** 3 + 1) }, "create", caps).fieldErrors.file,
      ).toHaveLength(1);
      // the default (direct) capability keeps the original 200 MiB limit and the title requirement
      expect(
        validateVisualInput({ ...base, title: "x", file: file("clip.mp4", "video/mp4", 2 * 1024 ** 3) }, "create").fieldErrors.file,
      ).toHaveLength(1);
      expect(validateVisualInput({ ...base, title: "", file: file("c.mp4", "video/mp4", 1) }, "create").fieldErrors.title).toBeTruthy();
    });

    it("images are valid under every capability", () => {
      for (const caps of [directUploadCapabilities, chunkedUploadCapabilities]) {
        expect(
          validateVisualInput(
            { title: "صورة", type: "upload", media_type: "image", file: file("p.jpg", "image/jpeg", 1024) },
            "create",
            caps,
          ).valid,
        ).toBe(true);
      }
    });
  });
});
