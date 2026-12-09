import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

import type { VisualDetail } from "../../domain/visuals.contracts";
import { TouristMeccaProvider } from "@/features/website/deployment-context";
import { VisualForm } from "./shared-visual-form";

const render = (initial?: VisualDetail, largeVideo = false) =>
  renderToStaticMarkup(
    <TouristMeccaProvider enabled={largeVideo}>
      <VisualForm
        sections={[]}
        {...(initial === undefined ? {} : { initial })}
      />
    </TouristMeccaProvider>,
  );

/** Value of the checked radio of a group, independent of attribute order. */
const checked = (html: string, name: string) => {
  const radios = html.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`, "g")) ?? [];
  const on = radios.find((tag) => /\schecked=""/.test(tag));
  return on === undefined ? undefined : /value="([^"]+)"/.exec(on)?.[1];
};

describe("shared visual form (SSR)", () => {
  it("creates videos by default and shows only video fields in Arabic", () => {
    const html = render();
    expect(html).toContain("نوع المرئية");
    expect(html).toContain("فيديو");
    expect(html).toContain("صورة (معلّقة)");
    expect(checked(html, "media_type")).toBe("video");
    expect(html).toContain("مصدر الفيديو");
    expect(html).toContain("رفع فيديو");
    expect(html).toContain("رابط فيديو خارجي");
    expect(html).toContain("أدخل الفيديو");
    expect(html).toContain("الصورة المصغرة للفيديو (اختيارية)");
    expect(html).toContain('accept=".mp4');
    expect(html).not.toContain("رفع صورة");
    expect(html).not.toContain("مصدر صورة المعلّقة");
    expect(html).toContain("إضافة مرئية");
    expect(html).not.toContain("المعلقة");
  });

  it("keeps an existing image as an image (the video default applies to new records only)", () => {
    const html = render({
      id: 1,
      title: "معلقة",
      type: "upload",
      media_type: "image",
      file: "https://cms.test/storage/visuals/posters/p.jpg",
    });
    expect(checked(html, "media_type")).toBe("image");
    expect(html).toContain("مصدر صورة المعلّقة");
    expect(html).toContain("رفع صورة");
    expect(html).toContain("رابط صورة خارجي");
    expect(html).toContain("أدخل معلّقة");
    expect(html).toContain('src="https://cms.test/storage/visuals/posters/p.jpg"');
    expect(html).not.toContain("الصورة المصغرة للفيديو");
    expect(html).toContain("حفظ التعديلات");
  });

  it("keeps an existing uploaded video as a playable video, not an <img>", () => {
    const html = render({
      id: 2,
      title: "فيديو",
      type: "upload",
      media_type: "video",
      file: "https://cms.test/storage/visuals/videos/a.mp4",
      thumbnail: "https://cms.test/storage/visuals/thumbnails/a.jpg",
    });
    expect(checked(html, "media_type")).toBe("video");
    expect(html).toContain("<video");
    expect(html).toContain('src="https://cms.test/storage/visuals/videos/a.mp4"');
    expect(html).not.toMatch(/<img[^>]*visuals\/videos\/a\.mp4/);
  });

  it("previews a YouTube link with an embed and does not preselect a kind for ambiguous legacy records", () => {
    const youtube = render({
      id: 3,
      title: "يوتيوب",
      type: "link",
      media_type: "video",
      url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    });
    expect(youtube).toContain("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(youtube).toContain('value="https://www.youtube.com/watch?v=dQw4w9WgXcQ"');

    const ambiguous = render({ id: 4, title: "؟", type: "link", url: "https://example.com/watch/1" });
    expect(checked(ambiguous, "media_type")).toBeUndefined();
    expect(ambiguous).toContain("تعذّر تحديد نوع هذه المرئية القديمة");
  });

  it("gives the large-video deployment the same dual-media interface (video default, image available, optional title, 3 GB)", () => {
    const html = render(undefined, true);
    expect(checked(html, "media_type")).toBe("video");
    expect(html).toContain("صورة (معلّقة)");
    expect(html).toContain("رفع فيديو");
    expect(html).toContain("العنوان (اختياري)");
    expect(html).toContain("٣ جيجابايت".replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))));
    const image = render(
      { id: 9, title: "معلقة", type: "upload", media_type: "image", file: "https://cms.test/storage/visuals/posters/p.jpg" },
      true,
    );
    expect(checked(image, "media_type")).toBe("image");
    expect(image).toContain("رفع صورة");
    expect(image).not.toContain("الصورة المصغرة للفيديو");
  });
});
