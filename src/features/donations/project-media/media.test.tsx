import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
vi.mock("server-only", () => ({}));
vi.mock("@/core/api/server-api-client", () => ({ serverApiClient: {} }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));
import { createServerApiClient } from "@/core/api/server-api-client.core";
import { GalleryMediaRepository } from "@/features/gallery-media/infrastructure/gallery-media.repository";
import { mediaBff } from "./media-bff";
import {
  ProjectMediaRepository,
  completeGallery,
  galleryPresentation,
} from "./media.repository";
import {
  attachSchema,
  reorderSchema,
  mediaSnapshotSchema,
  attachmentResource,
  approvedType,
  mediaPreviewUrl,
  validImageOrder,
  type Attachment,
  type MediaSnapshot,
} from "./media.contracts";
import { ProjectMediaView } from "./media-ui";
import { mediaMutation } from "./media.client";
import type {
  AdminSummary,
  DashboardPermission,
} from "@/features/auth/domain/auth.contracts";
const image: Attachment = {
  id: 10,
  uuid: "synthetic-10",
  type: "image",
  url: "https://synthetic.test/storage/image.jpg",
  mime_type: "image/jpeg",
  caption: "تعليق عربي طويل ".repeat(12),
  sort_order: 0,
};
const second = { ...image, id: 11, uuid: "synthetic-11", sort_order: 1 };
const third = { ...image, id: 12, uuid: "synthetic-12", sort_order: 2 };
const video: Attachment = {
  ...image,
  id: 13,
  uuid: "synthetic-13",
  type: "video",
  mime_type: "video/mp4",
  url: "https://synthetic.test/storage/video.mp4",
};
const project: MediaSnapshot = {
  id: 1,
  title: "مشروع تجريبي",
  reference: "PRJ-1",
  cover_image: image,
  gallery_images: [second, third],
  videos: [video],
};
const galleryAsset = (id = 1) => ({
  id,
  type: "image" as const,
  original_name: `synthetic-${id}.jpg`,
  mime_type: "image/jpeg",
  size: 1,
  url: "https://synthetic.test/storage/image.jpg",
  path: "private-not-for-props",
  uploaded_by: 42,
});
const actor = (grants: DashboardPermission[], admin = false): AdminSummary => ({
  id: "42",
  name: "Fixture",
  email: "test@example.test",
  role: admin ? "admin" : "editor",
  isActive: true,
  dashboardPermissions: grants,
});
const all: DashboardPermission[] = [
  "donations.projects.view",
  "donations.projects.manage",
  "gallery.manage",
];
function setup(
  grants = all,
  handler?: (url: string, init: RequestInit | undefined) => Response,
  admin = false,
) {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockImplementation(async (input, init) => {
      const url = String(input);
      if (handler) return handler(url, init);
      if (url.includes("gallery-media"))
        return Response.json({
          data: [galleryAsset()],
          current_page: 1,
          per_page: 100,
          last_page: 1,
          total: 1,
        });
      if (init?.method === "GET") return Response.json({ data: project });
      if (init?.method === "DELETE") return new Response(null, { status: 204 });
      if (url.endsWith("/reorder"))
        return Response.json({
          data: [image, third, second].map((item, sort_order) => ({
            ...item,
            sort_order,
          })),
        });
      if (url.endsWith("/cover"))
        return Response.json({ data: { ...second, sort_order: 0 } });
      return Response.json({ data: second }, { status: 201 });
    });
  const client = createServerApiClient({
    baseUrl: () => "https://synthetic.test/api",
    normalizeApiBase: true,
    fetch,
  });
  return {
    fetch,
    deps: {
      galleryEnabled: true,
      token: "synthetic-token" as string | undefined,
      auth: {
        getCurrentAdmin: vi.fn().mockResolvedValue(actor(grants, admin)),
      },
      repository: new ProjectMediaRepository(client),
      gallery: new GalleryMediaRepository(client),
    },
  };
}
function request(
  body: unknown = {},
  method = "POST",
  origin = "https://dashboard.test",
) {
  return new Request("https://dashboard.test/api/donations/projects/1/media", {
    method,
    headers: { origin, "Content-Type": "application/json" },
    ...(method === "DELETE" && body === undefined
      ? {}
      : { body: JSON.stringify(body) }),
  });
}
const attachment = { gallery_media_id: 1, role: "gallery", caption: null };
const order = {
  items: [
    { id: 10, sort_order: 0 },
    { id: 12, sort_order: 1 },
    { id: 11, sort_order: 2 },
  ],
};
afterEach(() => vi.unstubAllGlobals());
describe("Project media DTO and URL contracts", () => {
  it.each(["cover", "gallery", "video"])(
    "accepts actual role %s and nullable caption",
    (role) =>
      expect(attachSchema.parse({ ...attachment, role })).toMatchObject({
        role,
        caption: null,
      }),
  );
  it("supports Unicode caption length without UTF16 truncation", () => {
    expect(
      attachSchema.safeParse({ ...attachment, caption: "😀".repeat(255) })
        .success,
    ).toBe(true);
    expect(
      attachSchema.safeParse({ ...attachment, caption: "😀".repeat(256) })
        .success,
    ).toBe(false);
  });
  it.each([0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, "1"])(
    "rejects asset id %s",
    (gallery_media_id) =>
      expect(
        attachSchema.safeParse({ ...attachment, gallery_media_id }).success,
      ).toBe(false),
  );
  it.each([
    "file",
    "external_url",
    "path",
    "currency",
    "status",
    "collected_amount_minor",
    "reserved_amount_minor",
    "target_amount",
  ])("rejects authored %s", (key) =>
    expect(
      attachSchema.safeParse({ ...attachment, [key]: "value" }).success,
    ).toBe(false),
  );
  it.each(["image", "audio", "delete", "svg", ""])(
    "rejects unknown role %s",
    (role) =>
      expect(attachSchema.safeParse({ ...attachment, role }).success).toBe(
        false,
      ),
  );
  it.each([
    [],
    [{ id: 10, sort_order: -1 }],
    [
      { id: 10, sort_order: 0 },
      { id: 10, sort_order: 1 },
    ],
    [
      { id: 10, sort_order: 0 },
      { id: 11, sort_order: 0 },
    ],
  ])("rejects invalid reorder %j", (...items) =>
    expect(reorderSchema.safeParse({ items }).success).toBe(false),
  );
  it("validates complete image order while preserving cover", () => {
    expect(validImageOrder(project, order)).toBe(true);
    expect(
      validImageOrder(project, { items: [{ id: 11, sort_order: 0 }] }),
    ).toBe(false);
    expect(
      validImageOrder(project, {
        items: [
          { id: 10, sort_order: 1 },
          { id: 11, sort_order: 0 },
          { id: 12, sort_order: 2 },
        ],
      }),
    ).toBe(false);
    expect(
      validImageOrder(project, {
        items: [
          { id: 10, sort_order: 0 },
          { id: 13, sort_order: 1 },
          { id: 12, sort_order: 2 },
        ],
      }),
    ).toBe(false);
  });
  it("validates actual envelopes and strips unrelated project financial data", () => {
    expect(attachmentResource.safeParse(image).success).toBe(false);
    expect(attachmentResource.parse({ data: image }).data.uuid).toBe(
      "synthetic-10",
    );
    expect(
      mediaSnapshotSchema.parse({
        ...project,
        collected_amount_minor: "secret",
      }),
    ).not.toHaveProperty("collected_amount_minor");
  });
  it.each([
    "image/bmp",
    "image/heic",
    "image/heif",
    "image/svg+xml",
    "text/html",
    "video/x-msvideo",
    "video/x-matroska",
    "video/3gpp",
  ])("excludes Gallery-only/unsafe MIME %s", (mime) =>
    expect(
      approvedType(mime.startsWith("video") ? "video" : "image", mime),
    ).toBe(false),
  );
  it.each([
    "https://evil.test/a.jpg",
    "javascript:alert(1)",
    "//evil.test/a.jpg",
    "https://user:pass@synthetic.test/a.jpg",
    "https://synthetic.test/a.svg",
    "https://synthetic.test/a.html",
    "https://synthetic.test/a.jpg?token=secret",
    "https://synthetic.test/a.jpg#secret",
  ])("omits untrusted media URL %s", (url) =>
    expect(
      mediaPreviewUrl({ ...image, url }, "https://synthetic.test/api"),
    ).toBeNull(),
  );
  it("resolves trusted public storage without credentials or private paths", () => {
    expect(
      mediaPreviewUrl(
        { ...image, url: "/storage/image.jpg" },
        "https://synthetic.test/api",
      ),
    ).toBe("https://synthetic.test/storage/image.jpg");
    expect(
      mediaPreviewUrl(
        { ...image, mime_type: "text/html" },
        "https://synthetic.test",
      ),
    ).toBeNull();
    const [choice] = galleryPresentation(
      [galleryAsset()],
      "https://synthetic.test",
    );
    expect(choice?.url).toBe("/api/gallery-media/1/file");
  });
});
describe("Complete Gallery reuse", () => {
  it("loads an asset beyond page100 and hides confidential metadata", async () => {
    const { deps, fetch } = setup(all, (url) => {
      const page = Number(new URL(url).searchParams.get("page"));
      return Response.json({
        data:
          page === 1
            ? Array.from({ length: 100 }, (_, i) => galleryAsset(i + 1))
            : [galleryAsset(101)],
        current_page: page,
        per_page: 100,
        last_page: 2,
        total: 101,
      });
    });
    const result = await completeGallery(deps.gallery, "synthetic-token");
    expect(result.success && result.data.length).toBe(101);
    expect(result.success && result.data[100]?.id).toBe(101);
    expect(result.success && result.data[0]).not.toHaveProperty("path");
    expect(result.success && result.data[0]).not.toHaveProperty("uploaded_by");
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it.each([
    "missing-metadata",
    "short-page",
    "duplicate-id",
    "wrong-page",
    "wrong-total",
    "unavailable",
  ])("fails safely on %s pagination", async (mode) => {
    const { deps } = setup(all, (url) => {
      const page = Number(new URL(url).searchParams.get("page"));
      if (mode === "unavailable") return Response.json({}, { status: 503 });
      return Response.json({
        data:
          mode === "short-page"
            ? []
            : page === 1
              ? Array.from({ length: 100 }, (_, i) =>
                  galleryAsset(mode === "duplicate-id" ? 1 : i + 1),
                )
              : [galleryAsset(101)],
        current_page: mode === "wrong-page" ? 2 : page,
        per_page: 100,
        ...(mode === "missing-metadata" ? {} : { last_page: 2 }),
        total: mode === "wrong-total" && page === 2 ? 102 : 101,
      });
    });
    expect((await completeGallery(deps.gallery, "token")).success).toBe(false);
  });
});
describe("Current actor and parent context", () => {
  it("disabled Gallery module prevents catalog and attachment access", async () => {
    const { deps, fetch } = setup();
    deps.galleryEnabled = false;
    expect(
      (await mediaBff(request(attachment), "attach", deps, "1")).status,
    ).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each([
    { grants: [] },
    { grants: ["donations.projects.view"] },
    { grants: ["donations.projects.manage"] },
    { grants: ["gallery.manage"] },
    { grants: ["donations.projects.manage", "gallery.manage"] },
    { grants: ["donations.projects.view", "donations.projects.manage"] },
  ])("denies attachment without exact grants $grants", async ({ grants }) => {
    const { deps, fetch } = setup(grants as DashboardPermission[]);
    expect(
      (await mediaBff(request(attachment), "attach", deps, "1")).status,
    ).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("missing cookie does not lookup actor or protected resources", async () => {
    const { deps, fetch } = setup();
    deps.token = undefined;
    expect(
      (await mediaBff(request(attachment), "attach", deps, "1")).status,
    ).toBe(401);
    expect(deps.auth.getCurrentAdmin).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each([401, 403, 503])(
    "actor lookup failure %i prevents protected media operations",
    async (status) => {
      const { deps, fetch } = setup();
      deps.auth.getCurrentAdmin.mockRejectedValue({ status });
      expect(
        (await mediaBff(request(attachment), "attach", deps, "1")).status,
      ).toBe(status);
      expect(fetch).not.toHaveBeenCalled();
    },
  );
  it.each(["https://evil.test", "null", "https://dashboard.test.evil.test"])(
    "rejects origin %s before actor lookup",
    async (origin) => {
      const { deps, fetch } = setup();
      expect(
        (
          await mediaBff(
            request(attachment, "POST", origin),
            "attach",
            deps,
            "1",
          )
        ).status,
      ).toBe(403);
      expect(fetch).not.toHaveBeenCalled();
      expect(deps.auth.getCurrentAdmin).not.toHaveBeenCalled();
    },
  );
  it.each(["../1", "0", "1/cover", "9007199254740993"])(
    "rejects project id %s before reads",
    async (id) => {
      const { deps, fetch } = setup();
      expect(
        (await mediaBff(request(attachment), "attach", deps, id)).status,
      ).toBe(404);
      expect(fetch).not.toHaveBeenCalled();
    },
  );
  it("ordinary admin uses existing backend permission policy", async () => {
    const { deps } = setup([], undefined, true);
    expect(
      (await mediaBff(request(attachment), "attach", deps, "1")).status,
    ).toBe(201);
  });
  it("manager without Gallery can change cover without Gallery reads", async () => {
    const { deps, fetch } = setup([
      "donations.projects.view",
      "donations.projects.manage",
    ]);
    expect(
      (await mediaBff(request({}, "PUT"), "cover", deps, "1", "11")).status,
    ).toBe(200);
    expect(
      fetch.mock.calls.some((call) =>
        String(call[0]).includes("gallery-media"),
      ),
    ).toBe(false);
  });
  it.each(["13", "999"])(
    "denies non-image/wrong-parent cover %s before mutation",
    async (id) => {
      const { deps, fetch } = setup();
      expect(
        (await mediaBff(request({}, "PUT"), "cover", deps, "1", id)).status,
      ).toBe(422);
      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );
  it("denies wrong-project detach before DELETE", async () => {
    const { deps, fetch } = setup();
    expect(
      (
        await mediaBff(
          new Request(
            "https://dashboard.test/api/donations/projects/1/media/99",
            { method: "DELETE", headers: { origin: "https://dashboard.test" } },
          ),
          "detach",
          deps,
          "1",
          "99",
        )
      ).status,
    ).toBe(422);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
describe("Fixed media operations and acknowledgements", () => {
  it("attaches with exact201 and sends only permitted fields", async () => {
    const { deps, fetch } = setup();
    const response = await mediaBff(request(attachment), "attach", deps, "1");
    expect(response.status).toBe(201);
    const call = fetch.mock.calls.at(-1)!;
    expect(String(call[0])).toBe(
      "https://synthetic.test/api/admin/donation-projects/1/media",
    );
    expect(JSON.parse(call[1]?.body as string)).toEqual(attachment);
    expect(new Headers(call[1]?.headers).get("authorization")).toBe(
      "Bearer synthetic-token",
    );
    expect(call[1]?.cache).toBe("no-store");
  });
  it.each(["type", "mime", "missing-id"])(
    "does not trust supplied id when catalog rejects %s",
    async (mode) => {
      const { deps, fetch } = setup(all, (url) =>
        url.includes("gallery-media")
          ? Response.json({
              data: [
                {
                  ...galleryAsset(),
                  id: mode === "missing-id" ? 99 : 1,
                  type: mode === "type" ? "video" : "image",
                  mime_type: mode === "mime" ? "image/svg+xml" : "image/jpeg",
                },
              ],
              current_page: 1,
              per_page: 100,
              last_page: 1,
              total: 1,
            })
          : Response.json({ data: project }),
      );
      expect(
        (await mediaBff(request(attachment), "attach", deps, "1")).status,
      ).toBe(422);
      expect(fetch.mock.calls.every((call) => call[1]?.method === "GET")).toBe(
        true,
      );
    },
  );
  it("reorders complete images while retaining cover zero and excluding video", async () => {
    const { deps, fetch } = setup();
    expect(
      (await mediaBff(request(order, "PUT"), "reorder", deps, "1")).status,
    ).toBe(200);
    expect(JSON.parse(fetch.mock.calls.at(-1)?.[1]?.body as string)).toEqual(
      order,
    );
  });
  it("rejects partial reorder before write even though backend accepts subsets", async () => {
    const { deps, fetch } = setup();
    expect(
      (
        await mediaBff(
          request({ items: [{ id: 11, sort_order: 0 }] }, "PUT"),
          "reorder",
          deps,
          "1",
        )
      ).status,
    ).toBe(422);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("detaches only association and returns empty204 without parsing JSON", async () => {
    const { deps, fetch } = setup();
    const response = await mediaBff(
      new Request("https://dashboard.test/api/donations/projects/1/media/11", {
        method: "DELETE",
        headers: { origin: "https://dashboard.test" },
      }),
      "detach",
      deps,
      "1",
      "11",
    );
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    const call = fetch.mock.calls.at(-1)!;
    expect(String(call[0])).toBe(
      "https://synthetic.test/api/admin/donation-projects/1/media/11",
    );
    expect(call[1]?.body).toBeUndefined();
    expect(
      fetch.mock.calls.some((call) =>
        String(call[0]).includes("gallery-media"),
      ),
    ).toBe(false);
  });
  it.each([401, 403, 404, 409, 422, 503])(
    "retains backend %i without mutation retry",
    async (status) => {
      const { deps, fetch } = setup(all, (_url, init) =>
        init?.method === "GET"
          ? Response.json({ data: project })
          : Response.json(
              {
                message: "Denied",
                errors: {
                  media: ["Wrong parent, missing file or ownership denied"],
                },
              },
              { status },
            ),
      );
      const response = await mediaBff(
        request({}, "PUT"),
        "cover",
        deps,
        "1",
        "11",
      );
      expect(response.status).toBe(status);
      expect((await response.json()).success).toBe(false);
      expect(
        fetch.mock.calls.filter((call) => call[1]?.method === "PUT"),
      ).toHaveLength(1);
    },
  );
  it.each([200, 202, 204])(
    "does not confirm non201 attachment %i",
    async (status) => {
      const { deps } = setup();
      vi.spyOn(deps.repository, "attach").mockImplementation(async () => {
        const client = createServerApiClient({
          baseUrl: () => "https://synthetic.test/api",
          fetch: async () =>
            new Response(
              status === 204 ? null : JSON.stringify({ data: second }),
              { status },
            ),
        });
        return new ProjectMediaRepository(client).attach(
          "1",
          { ...attachment, role: "gallery" },
          "token",
        );
      });
      expect(
        (await mediaBff(request(attachment), "attach", deps, "1")).status,
      ).toBe(502);
    },
  );
  it("rejects wrong cover acknowledgement", async () => {
    const { deps } = setup();
    vi.spyOn(deps.repository, "cover").mockResolvedValue({
      success: true,
      data: { data: video },
    });
    expect(
      (await mediaBff(request({}, "PUT"), "cover", deps, "1", "11")).status,
    ).toBe(502);
  });
  it("network failure does not retry", async () => {
    const { deps, fetch } = setup();
    fetch.mockRejectedValue(new Error("offline"));
    expect(
      (await mediaBff(request(attachment), "attach", deps, "1")).status,
    ).toBe(503);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
describe("Media presentation and browser transport", () => {
  it("viewer sees actual cover/gallery/video and captions without write controls", () => {
    const html = renderToStaticMarkup(
      <ProjectMediaView
        initial={project}
        choices={[]}
        canManage={false}
        canSelect={false}
        catalogAvailable={false}
        backendOrigin="https://synthetic.test"
      />,
    );
    expect(html).toContain("الصورة الرئيسية");
    expect(html).toContain(image.caption);
    expect(html).toContain("عرض ملف الفيديو");
    expect(html).not.toContain("إزالة من المشروع");
    expect(html).not.toContain("حفظ ترتيب الصور");
    expect(html).not.toContain("autoPlay");
  });
  it("manager without Gallery can manage attachments but not select assets", () => {
    const html = renderToStaticMarkup(
      <ProjectMediaView
        initial={project}
        choices={[]}
        canManage
        canSelect={false}
        catalogAvailable={false}
        backendOrigin="https://synthetic.test"
      />,
    );
    expect(html).toContain("اختيار الملفات يتطلب صلاحية");
    expect(html).toContain("تعيين كصورة رئيسية");
    expect(html).not.toContain('id="media-asset"');
    expect(html).not.toContain("/gallery-media/new");
  });
  it("empty and incomplete catalog states remain explicit", () => {
    const html = renderToStaticMarkup(
      <ProjectMediaView
        initial={{
          ...project,
          cover_image: null,
          gallery_images: [],
          videos: [],
        }}
        choices={[]}
        canManage
        canSelect
        catalogAvailable={false}
        backendOrigin="https://synthetic.test"
      />,
    );
    expect(html).toContain("لا توجد صورة رئيسية");
    expect(html).toContain("لا توجد فيديوهات");
    expect(html).toContain("تعذر تحميل معرض الوسائط كاملاً");
    expect(html).toContain("/dashboard/gallery-media/new");
  });
  it("browser DELETE accepts204 without JSON and never targets Gallery deletion", async () => {
    const response = new Response(null, { status: 204 });
    const json = vi.spyOn(response, "json");
    const fetch = vi.fn().mockResolvedValue(response);
    vi.stubGlobal("fetch", fetch);
    await mediaMutation(1, "detach", undefined, 11);
    expect(json).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledWith(
      "/api/donations/projects/1/media/11",
      expect.objectContaining({
        method: "DELETE",
        credentials: "same-origin",
        cache: "no-store",
      }),
    );
  });
  it("browser network failure rejects once", async () => {
    const fetch = vi.fn().mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", fetch);
    await expect(
      mediaMutation(1, "cover", undefined, 11),
    ).rejects.toMatchObject({ status: 503 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("route inventory exposes only four fixed media operations and no upload or financial endpoint", () => {
    const files = [
      "route.ts",
      "reorder/route.ts",
      "[mediaId]/cover/route.ts",
      "[mediaId]/route.ts",
    ].map((file) =>
      readFileSync(
        resolve("src/app/api/donations/projects/[id]/media", file),
        "utf8",
      ),
    );
    expect(
      files.map((source) =>
        [...source.matchAll(/export async function (\w+)/g)].map(
          (match) => match[1],
        ),
      ),
    ).toEqual([["POST"], ["PUT"], ["PUT"], ["DELETE"]]);
    expect(files.join("\n")).not.toMatch(
      /refund|payment|reconciliation|gallery-media|upload/,
    );
  });
});
