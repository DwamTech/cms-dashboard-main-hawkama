import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/core/api/server-api-client", () => ({ serverApiClient: {} }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));
import { createServerApiClient } from "@/core/api/server-api-client.core";
import type {
  AdminSummary,
  DashboardPermission,
} from "@/features/auth/domain/auth.contracts";
import { canAccessDashboardRoute } from "@/core/authorization/dashboard-access";
import { getDashboardNavigation } from "@/shared/components/layout/dashboard-navigation";
import { categoriesBff } from "./categories-bff";
import { CategoriesRepository } from "./categories.repository";
import {
  categoryInputSchema,
  categoryPatchSchema,
  categoryPaginatorSchema,
  categorySchema,
  categoryQuery,
} from "./categories.contracts";
import { CategoryForm, CategoryList } from "./categories-ui";
import { CategoryClientError, categoryMutation } from "./categories.client";

const category = {
  id: 1,
  uuid: "synthetic-category",
  name: "تصنيف عربي طويل ".repeat(5),
  slug: "تصنيف-عربي",
  description: "وصف التصنيف",
  is_active: true,
  created_at: "2026-10-24T00:00:00Z",
  updated_at: null,
};
const page = {
  data: [category],
  current_page: 2,
  last_page: 3,
  per_page: 15,
  total: 40,
};
const values = {
  name: "تصنيف",
  slug: "تصنيف عربي",
  description: null,
  is_active: false,
};
const actor = (
  grants: DashboardPermission[] = [],
  admin = false,
): AdminSummary => ({
  id: "1",
  name: "Actor",
  email: "test@example.test",
  role: admin ? "admin" : "editor",
  isActive: true,
  dashboardPermissions: grants,
});
function setup(
  grants: DashboardPermission[],
  response: () => Response = () => Response.json(category),
  admin = false,
) {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockImplementation(async () => response());
  const auth = {
    getCurrentAdmin: vi.fn().mockResolvedValue(actor(grants, admin)),
  };
  const repository = new CategoriesRepository(
    createServerApiClient({
      baseUrl: () => "https://synthetic.test/api",
      normalizeApiBase: true,
      fetch,
    }),
  );
  return {
    fetch,
    deps: { token: "synthetic-token" as string | undefined, auth, repository },
  };
}
function request(
  method = "GET",
  body?: unknown,
  origin = "https://dashboard.test",
  query = "",
) {
  return new Request(
    `https://dashboard.test/api/donations/categories${query}`,
    {
      method,
      headers: { origin, "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
  );
}
beforeEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.stubEnv("NODE_ENV", "test");
});

describe("Independent categories route and navigation authority", () => {
  it.each([
    {
      grants: ["donations.categories.view"],
      view: true,
      manage: false,
      projects: false,
    },
    {
      grants: ["donations.categories.manage"],
      view: false,
      manage: true,
      projects: false,
    },
    {
      grants: ["donations.categories.view", "donations.categories.manage"],
      view: true,
      manage: true,
      projects: false,
    },
    {
      grants: ["donations.projects.view"],
      view: false,
      manage: false,
      projects: true,
    },
    { grants: [], view: false, manage: false, projects: false },
  ] as Array<{
    grants: DashboardPermission[];
    view: boolean;
    manage: boolean;
    projects: boolean;
  }>)("keeps $grants independent", ({ grants, view, manage, projects }) => {
    const user = actor(grants);
    expect(
      canAccessDashboardRoute(user, "/dashboard/donations/categories"),
    ).toBe(view);
    expect(
      canAccessDashboardRoute(user, "/dashboard/donations/categories/new"),
    ).toBe(manage);
    expect(
      canAccessDashboardRoute(user, "/dashboard/donations/categories/1/edit"),
    ).toBe(view && manage);
    expect(canAccessDashboardRoute(user, "/dashboard/donations")).toBe(
      projects,
    );
    expect(canAccessDashboardRoute(user, "/dashboard/donations/projects")).toBe(
      projects,
    );
    const menu = getDashboardNavigation(user).find(
      (item) => item.id === "donations",
    );
    expect(
      menu?.children?.some((item) => item.id === "donations-categories") ??
        false,
    ).toBe(view);
    if (view && !projects) {
      expect(menu?.href).toBe("/dashboard/donations/categories");
      expect(menu?.children?.map((item) => item.href)).toEqual([
        "/dashboard/donations/categories",
      ]);
    }
  });
  it("retains ordinary admin routes and unrelated navigation", () => {
    const user = actor([], true);
    for (const path of [
      "/dashboard/donations/categories",
      "/dashboard/donations/categories/new",
      "/dashboard/donations/categories/1/edit",
      "/dashboard/articles",
      "/dashboard/supervisors",
    ])
      expect(canAccessDashboardRoute(user, path)).toBe(true);
    expect(
      getDashboardNavigation(user)
        .find((item) => item.id === "donations")
        ?.children?.map((child) => child.href),
    ).toEqual([
      "/dashboard/donations",
      "/dashboard/donations/projects",
      "/dashboard/donations/categories",
      "/dashboard/donations/donors",
      "/dashboard/donations/records",
    ]);
  });
});

describe("Category DTOs and raw envelopes", () => {
  it("counts Unicode characters like Laravel's 255-character string limit", () => {
    expect(
      categoryInputSchema.safeParse({ name: "🌿".repeat(255), slug: "a" })
        .success,
    ).toBe(true);
    expect(
      categoryInputSchema.safeParse({ name: "a", slug: "🌿".repeat(256) })
        .success,
    ).toBe(false);
  });
  it("accepts only the raw paginator and category model", () => {
    expect(categoryPaginatorSchema.parse(page)).toEqual(page);
    expect(categorySchema.parse(category)).toEqual(category);
    expect(categorySchema.safeParse({ data: category }).success).toBe(false);
    expect(
      categoryPaginatorSchema.safeParse({ data: page.data, meta: page })
        .success,
    ).toBe(false);
  });
  it.each([
    {},
    { ...category, name: null },
    { ...category, slug: null },
    { ...category, is_active: "true" },
    { ...category, id: 0 },
  ])("fails closed on invalid category %j", (value) =>
    expect(categorySchema.safeParse(value).success).toBe(false),
  );
  it("preserves Arabic/free-form slug text without invented normalization", () =>
    expect(categoryInputSchema.parse(values)).toEqual(values));
  it.each([
    {},
    { name: "", slug: "s" },
    { name: "a", slug: "" },
    { name: " ", slug: "s" },
    { name: "a".repeat(256), slug: "s" },
    { name: "a", slug: "s".repeat(256) },
    { ...values, is_active: "false" },
    { ...values, currency: "EGP" },
    { ...values, amount_minor: 10 },
  ])("rejects invalid writes %j", (value) =>
    expect(categoryInputSchema.safeParse(value).success).toBe(false),
  );
  it("supports nullable/optional description, optional boolean and partial PATCH", () => {
    expect(
      categoryInputSchema.safeParse({ name: "a", slug: "b" }).success,
    ).toBe(true);
    expect(
      categoryInputSchema.safeParse({
        name: "a".repeat(255),
        slug: "s".repeat(255),
        description: "d".repeat(1000),
        is_active: false,
      }).success,
    ).toBe(true);
    expect(categoryPatchSchema.parse({ is_active: false })).toEqual({
      is_active: false,
    });
    expect(categoryPatchSchema.safeParse({}).success).toBe(false);
  });
  it("uses only page and bounded per_page queries", () => {
    expect(
      categoryQuery({
        page: "2",
        per_page: "999",
        search: "unsupported",
        status: "active",
      }),
    ).toEqual({ page: 2, per_page: 100 });
    expect(categoryQuery({ page: ["1", "2"], per_page: "-1" })).toEqual({});
  });
});

describe("Server BFF authorization and exact Laravel requests", () => {
  it("sends the verified nullable/default values on create without changing PATCH omission", async () => {
    const { fetch, deps } = setup(["donations.categories.manage"]);
    await categoriesBff(
      request("POST", { name: "a", slug: "b" }),
      "create",
      deps,
    );
    expect(JSON.parse(fetch.mock.calls[0]![1]?.body as string)).toEqual({
      name: "a",
      slug: "b",
      description: null,
      is_active: true,
    });
    await categoriesBff(
      request("PATCH", { is_active: false }),
      "update",
      deps,
      "1",
    );
    expect(JSON.parse(fetch.mock.calls[1]![1]?.body as string)).toEqual({
      is_active: false,
    });
  });
  it("preserves a stale edit's 404 instead of reporting a successful PATCH", async () => {
    const { deps } = setup(["donations.categories.manage"], () =>
      Response.json({ message: "Not found" }, { status: 404 }),
    );
    const result = await categoriesBff(
      request("PATCH", values),
      "update",
      deps,
      "1",
    );
    expect(result.status).toBe(404);
    expect((await result.json()).success).toBe(false);
  });
  it("reads the authenticated raw list and detail", async () => {
    const { fetch, deps } = setup(["donations.categories.view"], () =>
      Response.json(page),
    );
    expect(
      (
        await categoriesBff(
          request("GET", undefined, undefined, "?page=2&per_page=25&search=no"),
          "list",
          deps,
        )
      ).status,
    ).toBe(200);
    expect(String(fetch.mock.calls[0]![0])).toBe(
      "https://synthetic.test/api/admin/donation-project-categories?page=2&per_page=25",
    );
    const detail = setup(["donations.categories.view"]);
    expect(
      (await categoriesBff(request(), "detail", detail.deps, "1")).status,
    ).toBe(200);
    expect(String(detail.fetch.mock.calls[0]![0])).toMatch(
      /\/admin\/donation-project-categories\/1$/,
    );
  });
  it.each(["create", "update", "remove"] as const)(
    "view-only never performs %s",
    async (operation) => {
      const { fetch, deps } = setup(["donations.categories.view"]);
      expect(
        (
          await categoriesBff(
            request(
              operation === "create"
                ? "POST"
                : operation === "update"
                  ? "PATCH"
                  : "DELETE",
              operation === "remove" ? undefined : values,
            ),
            operation,
            deps,
            "1",
          )
        ).status,
      ).toBe(403);
      expect(fetch).not.toHaveBeenCalled();
    },
  );
  it.each([
    { grants: [] },
    { grants: ["donations.projects.view"] },
    { grants: ["donations.categories.manage"] },
  ] as Array<{ grants: DashboardPermission[] }>)(
    "unauthorized reads are denied with grants %j",
    async ({ grants }) => {
      const { fetch, deps } = setup(grants);
      for (const operation of ["list", "detail"] as const)
        expect(
          (await categoriesBff(request(), operation, deps, "1")).status,
        ).toBe(403);
      expect(fetch).not.toHaveBeenCalled();
    },
  );
  it.each(["create", "update", "remove"] as const)(
    "manage-only %s independently follows backend write authority",
    async (operation) => {
      const { fetch, deps } = setup(["donations.categories.manage"], () =>
        operation === "remove"
          ? new Response(null, { status: 204 })
          : Response.json(category),
      );
      const method =
        operation === "create"
          ? "POST"
          : operation === "update"
            ? "PATCH"
            : "DELETE";
      const result = await categoriesBff(
        request(method, operation === "remove" ? undefined : values),
        operation,
        deps,
        "1",
      );
      expect(result.status).toBe(
        operation === "create" ? 201 : operation === "remove" ? 204 : 200,
      );
      const [url, init] = fetch.mock.calls[0]!;
      expect(String(url)).toBe(
        `https://synthetic.test/api/admin/donation-project-categories${operation === "create" ? "" : "/1"}`,
      );
      expect(init).toMatchObject({ method, cache: "no-store" });
      expect(new Headers(init?.headers).get("authorization")).toBe(
        "Bearer synthetic-token",
      );
      if (operation !== "remove")
        expect(JSON.parse(init?.body as string)).toEqual(values);
      else expect(await result.text()).toBe("");
      expect(String(url)).not.toContain("token");
    },
  );
  it("permits ordinary admin category writes without a new grant", async () => {
    const { deps } = setup([], () => Response.json(category), true);
    expect(
      (await categoriesBff(request("POST", values), "create", deps)).status,
    ).toBe(201);
  });
  it.each(["https://evil.test", "null", ""])(
    "denies unsafe origin %s before any lookup or mutation",
    async (origin) => {
      const { fetch, deps } = setup(["donations.categories.manage"]);
      expect(
        (await categoriesBff(request("POST", values, origin), "create", deps))
          .status,
      ).toBe(403);
      expect(fetch).not.toHaveBeenCalled();
      expect(deps.auth.getCurrentAdmin).not.toHaveBeenCalled();
    },
  );
  it("uses the production canonical origin", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DASHBOARD_ORIGIN", "https://canonical.test");
    const { fetch, deps } = setup(["donations.categories.manage"]);
    expect(
      (await categoriesBff(request("POST", values), "create", deps)).status,
    ).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("denies missing session without lookup or category calls", async () => {
    const { fetch, deps } = setup([]);
    deps.token = undefined;
    expect(
      (await categoriesBff(request("POST", values), "create", deps)).status,
    ).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
    expect(deps.auth.getCurrentAdmin).not.toHaveBeenCalled();
  });
  it.each([401, 403, 503])(
    "fails closed on auth lookup status %i",
    async (status) => {
      const { fetch, deps } = setup(["donations.categories.manage"]);
      deps.auth.getCurrentAdmin.mockRejectedValue({ status });
      expect(
        (await categoriesBff(request("POST", values), "create", deps)).status,
      ).toBe(status);
      expect(fetch).not.toHaveBeenCalled();
    },
  );
  it.each(["0", "../projects", "1?token=x", "-1"])(
    "rejects invalid id %s",
    async (id) => {
      const { fetch, deps } = setup(["donations.categories.manage"]);
      expect(
        (await categoriesBff(request("DELETE"), "remove", deps, id)).status,
      ).toBe(404);
      expect(fetch).not.toHaveBeenCalled();
    },
  );
  it("returns local validation errors and never forwards unrelated DTO fields", async () => {
    const { fetch, deps } = setup(["donations.categories.manage"]);
    const result = await categoriesBff(
      request("POST", { ...values, currency: "EGP" }),
      "create",
      deps,
    );
    expect(result.status).toBe(422);
    expect(fetch).not.toHaveBeenCalled();
    const required = await categoriesBff(request("POST", {}), "create", deps);
    expect((await required.json()).error.fieldErrors).toMatchObject({
      name: expect.any(Array),
      slug: expect.any(Array),
    });
  });
  it("rejects malformed JSON", async () => {
    const { fetch, deps } = setup(["donations.categories.manage"]);
    const bad = new Request("https://dashboard.test/api/donations/categories", {
      method: "POST",
      headers: { origin: "https://dashboard.test" },
      body: "{",
    });
    expect((await categoriesBff(bad, "create", deps)).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("preserves duplicate slug field errors", async () => {
    const { deps } = setup(["donations.categories.manage"], () =>
      Response.json(
        {
          message: "The slug has already been taken.",
          errors: { slug: ["The slug has already been taken."] },
        },
        { status: 422 },
      ),
    );
    for (const operation of ["create", "update"] as const) {
      const response = await categoriesBff(
        request(operation === "create" ? "POST" : "PATCH", values),
        operation,
        deps,
        "1",
      );
      expect(response.status).toBe(422);
      expect((await response.json()).error.fieldErrors.slug).toEqual([
        "The slug has already been taken.",
      ]);
    }
  });
  it.each([401, 403, 404, 422, 503])(
    "preserves delete error %i without a false 204",
    async (status) => {
      const { deps } = setup(["donations.categories.manage"], () =>
        Response.json(
          {
            message:
              status === 422
                ? "Referenced categories cannot be deleted."
                : "Failed",
          },
          { status },
        ),
      );
      const response = await categoriesBff(
        request("DELETE"),
        "remove",
        deps,
        "1",
      );
      expect(response.status).toBe(status);
      expect((await response.json()).success).toBe(false);
    },
  );
  it("rejects invalid upstream envelopes", async () => {
    const { deps } = setup(["donations.categories.view"], () =>
      Response.json({ data: category }),
    );
    const result = await categoriesBff(request(), "detail", deps, "1");
    expect((await result.json()).error.code).toBe("INVALID_BACKEND_RESPONSE");
  });
});

describe("Category views and mutation client", () => {
  it("renders genuine fields and paginator links without management controls for viewers", () => {
    const html = renderToStaticMarkup(
      <CategoryList paginator={page} canManage={false} />,
    );
    for (const text of [
      category.name,
      category.slug,
      category.description,
      "نشط",
      "page=3&amp;per_page=15",
    ])
      expect(html).toContain(text);
    for (const text of [
      "إضافة تصنيف",
      "تعديل",
      "حذف",
      'name="search"',
      "EGP",
      "إجمالي التبرعات",
      "عدد المشاريع",
    ])
      expect(html).not.toContain(text);
  });
  it("shows only supported manager actions and no deletion before confirmation", () => {
    const html = renderToStaticMarkup(
      <CategoryList paginator={page} canManage />,
    );
    expect(html).toContain("إضافة تصنيف");
    expect(html).toContain("/1/edit");
    expect(html).toContain("حذف");
    expect(html).not.toContain("تأكيد الحذف");
  });
  it("renders empty results and inactive state", () => {
    expect(
      renderToStaticMarkup(
        <CategoryList paginator={{ ...page, data: [] }} canManage={false} />,
      ),
    ).toContain("لا توجد تصنيفات في هذه الصفحة");
    expect(
      renderToStaticMarkup(
        <CategoryList
          paginator={{ ...page, data: [{ ...category, is_active: false }] }}
          canManage={false}
        />,
      ),
    ).toContain("غير نشط");
  });
  it("hydrates actual edit fields; manage-only creation has no list link", () => {
    const html = renderToStaticMarkup(
      <CategoryForm initial={category} canView />,
    );
    for (const value of [
      category.name,
      category.slug,
      category.description,
      "checked=",
      "حفظ التغييرات",
    ])
      expect(html).toContain(value);
    expect(
      renderToStaticMarkup(<CategoryForm canView={false} />),
    ).not.toContain("عرض التصنيفات");
  });
  it("handles DELETE 204 without attempting JSON and never retries", async () => {
    const response = new Response(null, { status: 204 });
    const json = vi.spyOn(response, "json");
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response);
    vi.stubGlobal("fetch", fetch);
    expect(await categoryMutation("DELETE", 1)).toBeUndefined();
    expect(json).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it.each([401, 403, 404, 422, 503])(
    "surfaces client error %i",
    async (status) => {
      const fetch = vi
        .fn<typeof globalThis.fetch>()
        .mockResolvedValue(Response.json({ success: false }, { status }));
      vi.stubGlobal("fetch", fetch);
      await expect(categoryMutation("DELETE", 1)).rejects.toMatchObject({
        status,
      });
      expect(fetch).toHaveBeenCalledTimes(1);
      if (status === 422)
        expect(new CategoryClientError(status, {}, true).message).toContain(
          "مرتبط بمشاريع",
        );
    },
  );
});
