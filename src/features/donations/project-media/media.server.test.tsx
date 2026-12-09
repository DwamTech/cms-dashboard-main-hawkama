import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiSuccess, apiFailure } from "@/core/api/api-response";
import type {
  AdminSummary,
  DashboardPermission,
} from "@/features/auth/domain/auth.contracts";
const mocks = vi.hoisted(() => ({
  guard: vi.fn(),
  request: vi.fn(),
  cookie: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: mocks.cookie }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
  notFound: () => {
    throw new Error("notFound");
  },
}));
vi.mock("@/core/api/server-api-client", () => ({
  serverApiClient: { request: mocks.request },
}));
vi.mock("@/server/dal/app-auth-guards", () => ({
  requireDashboardPermission: mocks.guard,
}));
vi.mock("@/server/auth-bff/runtime", () => ({
  getAuthBffRuntime: () => ({ ok: false }),
}));
vi.mock("@/core/env/server", () => ({
  serverEnv: {
    BACKEND_API_URL: "https://synthetic.test/api",
    DASHBOARD_MODULE_GALLERY_MEDIA_ENABLED: true,
  },
}));
import { readProjectMedia, safeSnapshot } from "./media.server";
import ProjectMediaPage from "@/app/(protected)/dashboard/donations/projects/[id]/media/page";
const project = {
  id: 1,
  title: "مشروع",
  reference: "PRJ-1",
  cover_image: null,
  gallery_images: [],
  videos: [],
};
const actor = (grants: DashboardPermission[]): AdminSummary => ({
  id: "1",
  name: "Fixture",
  email: "fixture@example.test",
  role: "editor",
  isActive: true,
  dashboardPermissions: grants,
});
beforeEach(() => {
  vi.resetAllMocks();
  mocks.cookie.mockReturnValue({ value: "synthetic-token" });
  mocks.guard.mockResolvedValue(actor(["donations.projects.view"]));
  mocks.request.mockResolvedValue(apiSuccess({ data: project }));
});
describe("Project media server guards and minimal props", () => {
  it("maps the backend attachment file to its authenticated BFF before rendering", () => {
    const item = {
      id: 1,
      uuid: "media",
      type: "image" as const,
      mime_type: "image/png",
      url: "https://synthetic.test/api/admin/donation-projects/1/media/1/file",
      caption: null,
      sort_order: 0,
    };
    expect(
      safeSnapshot({ ...project, cover_image: item }).cover_image?.url,
    ).toBe("/api/donations/projects/1/media/1/file");
  });
  it("view-only renders without Gallery discovery", async () => {
    const result = await readProjectMedia("1");
    expect(result.canManage).toBe(false);
    expect(result.canSelect).toBe(false);
    expect(result.initial).toEqual(project);
    expect(mocks.guard).toHaveBeenCalledWith("donations.projects.view");
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
  it("project manager without Gallery does not access hidden catalogs", async () => {
    mocks.guard.mockResolvedValue(
      actor(["donations.projects.view", "donations.projects.manage"]),
    );
    const result = await readProjectMedia("1");
    expect(result.canManage).toBe(true);
    expect(result.canSelect).toBe(false);
    expect(result.choices).toEqual([]);
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
  it.each(["manage-only", "gallery-only", "none"])(
    "view denial for %s prevents all protected reads",
    async () => {
      mocks.guard.mockRejectedValue(new Error("denied"));
      await expect(readProjectMedia("1")).rejects.toThrow("denied");
      expect(mocks.request).not.toHaveBeenCalled();
    },
  );
  it("authorized selector reuses complete Gallery loading and strips raw metadata", async () => {
    mocks.guard.mockResolvedValue(
      actor([
        "donations.projects.view",
        "donations.projects.manage",
        "gallery.manage",
      ]),
    );
    mocks.request
      .mockResolvedValueOnce(
        apiSuccess({ data: { ...project, collected_amount_minor: 1 } }),
      )
      .mockResolvedValueOnce(
        apiSuccess({
          current_page: 1,
          per_page: 100,
          last_page: 1,
          total: 1,
          data: [
            {
              id: 1,
              type: "image",
              original_name: "photo.jpg",
              mime_type: "image/jpeg",
              size: 1,
              path: "/private/raw",
              uploaded_by: 42,
              url: "https://evil.test/image.jpg",
            },
          ],
        }),
      );
    const result = await readProjectMedia("1");
    expect(result.catalogAvailable).toBe(true);
    expect(result.choices[0]).toEqual({
      id: 1,
      type: "image",
      original_name: "photo.jpg",
      mime_type: "image/jpeg",
      url: null,
    });
    expect(result.initial).not.toHaveProperty("collected_amount_minor");
  });
  it("incomplete catalog disables selector without partial choices", async () => {
    mocks.guard.mockResolvedValue(
      actor([
        "donations.projects.view",
        "donations.projects.manage",
        "gallery.manage",
      ]),
    );
    mocks.request
      .mockResolvedValueOnce(apiSuccess({ data: project }))
      .mockResolvedValueOnce(
        apiSuccess({ current_page: 1, per_page: 100, total: 1, data: [] }),
      );
    const result = await readProjectMedia("1");
    expect(result.catalogAvailable).toBe(false);
    expect(result.choices).toEqual([]);
  });
  it("failed project read does not fetch Gallery even for full grants", async () => {
    mocks.guard.mockResolvedValue(
      actor([
        "donations.projects.view",
        "donations.projects.manage",
        "gallery.manage",
      ]),
    );
    mocks.request.mockResolvedValue(
      apiFailure("BACKEND_UNAVAILABLE", { status: 503 }),
    );
    const result = await readProjectMedia("1");
    expect(result.initial).toBeNull();
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
  it("missing cookie prevents every upstream read", async () => {
    mocks.cookie.mockReturnValue(undefined);
    await expect(readProjectMedia("1")).rejects.toThrow("redirect:/login");
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("media page uses guarded actual data", async () => {
    expect(
      await ProjectMediaPage({ params: Promise.resolve({ id: "1" }) }),
    ).toBeTruthy();
    expect(mocks.guard).toHaveBeenCalledWith("donations.projects.view");
  });
  it("URL sanitation happens before media URLs enter initial props", () => {
    const item = {
      id: 1,
      uuid: "media",
      type: "image" as const,
      url: "https://synthetic.test/image.svg?token=secret",
      caption: null,
      mime_type: "image/jpeg",
      sort_order: 0,
    };
    expect(
      safeSnapshot({ ...project, cover_image: item }).cover_image?.url,
    ).toBeNull();
  });
});
