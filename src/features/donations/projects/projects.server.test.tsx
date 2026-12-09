import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiFailure, apiSuccess } from "@/core/api/api-response";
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
    DONATIONS_PROJECT_CURRENCY: undefined,
  },
}));
import {
  readProject,
  projectFormCategories,
  publicProjectMedia,
} from "./projects.server";
import NewProjectPage from "@/app/(protected)/dashboard/donations/projects/new/page";
import type { AdminSummary } from "@/features/auth/domain/auth.contracts";
import type { ProjectDetail } from "./projects.contracts";
const actor = {
  id: "1",
  name: "Fixture",
  email: "test@example.test",
  role: "editor",
  isActive: true,
  dashboardPermissions: ["donations.projects.manage"],
} satisfies AdminSummary;
beforeEach(() => {
  vi.resetAllMocks();
  mocks.cookie.mockReturnValue({ value: "synthetic-token" });
  mocks.guard.mockResolvedValue(actor);
  mocks.request.mockResolvedValue(apiSuccess({ data: {} }));
});
describe("Project guarded server loading", () => {
  it("detail guards view before authenticated uncached read", async () => {
    await readProject("1");
    expect(mocks.guard.mock.calls).toEqual([["donations.projects.view"]]);
    expect(mocks.request).toHaveBeenCalledWith(
      "/admin/donation-projects/1",
      expect.objectContaining({
        method: "GET",
        authorization: "Bearer synthetic-token",
        cache: "no-store",
      }),
    );
  });
  it.each(["donations.projects.view", "donations.projects.manage"])(
    "edit denial of %s prevents detail and category reads",
    async (missing) => {
      mocks.guard.mockImplementation(async (permission) => {
        if (permission === missing) throw new Error("denied");
        return actor;
      });
      await expect(readProject("1", true)).rejects.toThrow("denied");
      expect(mocks.request).not.toHaveBeenCalled();
    },
  );
  it("edit checks both distinct grants before detail", async () => {
    await readProject("1", true);
    expect(mocks.guard.mock.calls).toEqual([
      ["donations.projects.manage"],
      ["donations.projects.view"],
    ]);
  });
  it("manage-only creation renders without project or category GET", async () => {
    expect(await NewProjectPage()).toBeTruthy();
    expect(mocks.guard.mock.calls).toEqual([["donations.projects.manage"]]);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("creation denial occurs before any data read", async () => {
    mocks.guard.mockRejectedValue(new Error("denied"));
    await expect(NewProjectPage()).rejects.toThrow("denied");
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it.each(["0", "../1", "1?token=secret"])(
    "rejects invalid identifier %s",
    async (id) => {
      await expect(readProject(id)).rejects.toThrow("notFound");
      expect(mocks.request).not.toHaveBeenCalled();
    },
  );
  it("missing cookie prevents upstream read", async () => {
    mocks.cookie.mockReturnValue(undefined);
    await expect(readProject("1")).rejects.toThrow("redirect:/login");
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it.each([
    [401, "redirect:/login"],
    [403, "redirect:/dashboard/no-access"],
    [404, "notFound"],
  ] as const)("handles detail status %i", async (status, expected) => {
    mocks.request.mockResolvedValue(apiFailure("UNKNOWN_ERROR", { status }));
    await expect(readProject("1")).rejects.toThrow(expected);
  });
  it("unavailable result remains an error instead of fabricated detail", async () => {
    mocks.request.mockResolvedValue(
      apiFailure("BACKEND_UNAVAILABLE", { status: 503 }),
    );
    expect((await readProject("1")).result.success).toBe(false);
  });
  it("no category view means no hidden category lookup", async () => {
    expect(await projectFormCategories(actor)).toEqual({
      allowed: false,
      available: false,
      items: [],
    });
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("loads every category page including choices after first100", async () => {
    mocks.request
      .mockResolvedValueOnce(
        apiSuccess({
          data: Array.from({ length: 100 }, (_, i) => ({ id: i + 1 })),
          current_page: 1,
          last_page: 2,
        }),
      )
      .mockResolvedValueOnce(
        apiSuccess({
          data: [{ id: 101, is_active: true }],
          current_page: 2,
          last_page: 2,
        }),
      );
    const result = await projectFormCategories({
      ...actor,
      dashboardPermissions: ["donations.categories.view"],
    });
    expect(result.available).toBe(true);
    expect(result.items).toHaveLength(101);
    expect(result.items[100]?.id).toBe(101);
    expect(mocks.request).toHaveBeenNthCalledWith(
      2,
      "/admin/donation-project-categories",
      expect.objectContaining({ query: { page: 2, per_page: 100 } }),
    );
  });
  it.each(["failure", "wrong-page"])(
    "discards partial category choices on %s",
    async (mode) => {
      mocks.request
        .mockResolvedValueOnce(
          apiSuccess({ data: [{ id: 1 }], current_page: 1, last_page: 2 }),
        )
        .mockResolvedValueOnce(
          mode === "failure"
            ? apiFailure("BACKEND_UNAVAILABLE")
            : apiSuccess({ data: [{ id: 2 }], current_page: 1, last_page: 2 }),
        );
      expect(
        await projectFormCategories({
          ...actor,
          dashboardPermissions: ["donations.categories.view"],
        }),
      ).toEqual({ allowed: true, available: false, items: [] });
    },
  );
  it("maps scoped Admin attachment previews to the Dashboard BFF", () => {
    const project = {
      cover_image: {
        id: 2,
        type: "image",
        mime_type: "image/png",
        caption: null,
        url: "https://synthetic.test/api/admin/donation-projects/1/media/2/file",
      },
      gallery_images: [],
      videos: [],
    } as unknown as ProjectDetail;
    expect(publicProjectMedia(project)).toEqual([
      {
        id: 2,
        type: "image",
        caption: null,
        url: "/api/donations/projects/1/media/2/file",
      },
    ]);
  });
  it("only exposes trusted public media URLs without credentials", () => {
    const asset = (id: number, url: string) => ({
      mime_type: "image/jpeg",
      id,
      url,
      type: "image",
      caption: null,
    });
    const project = {
      cover_image: asset(1, "/storage/cover.jpg"),
      gallery_images: [
        asset(2, "https://evil.test/a.jpg"),
        asset(3, "javascript:alert(1)"),
        asset(4, "https://user:password@synthetic.test/a.jpg"),
        asset(5, "//evil.test/image"),
      ],
      videos: [],
    } as unknown as ProjectDetail;
    expect(publicProjectMedia(project)).toEqual([
      {
        id: 1,
        type: "image",
        url: "https://synthetic.test/storage/cover.jpg",
        caption: null,
      },
    ]);
  });
});
