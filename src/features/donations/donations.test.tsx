import { readFileSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/core/api/server-api-client", () => ({ serverApiClient: {} }));

import { apiFailure, apiSuccess } from "@/core/api/api-response";
import { createServerApiClient } from "@/core/api/server-api-client.core";
import { canAccessDashboardRoute } from "@/core/authorization/dashboard-access";
import type { AdminSummary } from "@/features/auth/domain/auth.contracts";
import { BackendAuthRepository } from "@/features/auth/infrastructure/backend-auth.repository";
import { getDashboardNavigation } from "@/shared/components/layout/dashboard-navigation";
import { createDonationsReadService } from "./application/donations.service";
import {
  projectPageSchema,
  overviewSchema,
} from "./domain/donations.contracts";
import { DonationsRepository } from "./infrastructure/donations.repository";
import {
  projectsHref,
  readProjectQuery,
} from "./infrastructure/donations.query";
import {
  DonationsFailure,
  DonationsOverview,
  DonationsProjects,
} from "./presentation/donations-views";
import { formatDonationMoney } from "./presentation/donations.format";

const actor: AdminSummary = {
  id: "2",
  name: "Viewer",
  email: "viewer@example.test",
  role: "editor",
  isActive: true,
  dashboardPermissions: ["donations.projects.view"],
};
const payload = {
  data: [
    {
      id: 1,
      reference: "PRJ-TEST",
      title: "مشروع تجريبي طويل ".repeat(8),
      category: { id: null, name: null, slug: null },
      country_code: "EG",
      currency: "EGP",
      status: "published",
      target_amount_minor: 10001,
      collected_amount_minor: 501,
      progress_percent: 5.01,
      acceptance_starts_at: "2026-10-20T00:00:00Z",
      acceptance_ends_at: null,
    },
  ],
  meta: { current_page: 2, last_page: 3, per_page: 1, total: 3 },
};
const page = projectPageSchema.parse(payload);
const summaryPayload = {
  data: {
    total: 8,
    lifecycle: { draft: 1, published: 4, paused: 1, closed: 1, archived: 1 },
    campaigns: {
      active: 1,
      funded: 1,
      expired: 1,
      closed: 1,
      upcoming: 0,
      reserved: 1,
      unavailable: 3,
    },
  },
};

describe("Complete overview aggregates", () => {
  it("reads the authenticated no-store aggregate without deriving counts from a page", async () => {
    const { repository, fetch } = repositoryWith(async () =>
      Response.json(summaryPayload),
    );
    const result = await repository.summary("synthetic-session");
    expect(result).toEqual(apiSuccess(overviewSchema.parse(summaryPayload)));
    const [url, options] = fetch.mock.calls[0]!;
    expect(String(url)).toContain("/api/admin/donation-projects/summary");
    expect(options?.cache).toBe("no-store");
    expect(new Headers(options?.headers).get("Authorization")).toBe(
      "Bearer synthetic-session",
    );
    const html = renderToStaticMarkup(
      <DonationsOverview
        total={apiSuccess(page)}
        published={apiSuccess(page)}
        summary={result}
      />,
    );
    expect(html).toContain("انتهت الفترة دون اكتمال التمويل");
    expect(html).toContain("حالات النشر والإدارة");
  });
  it("accepts the real optional category resource without losing the project page", () => {
    const parsed = projectPageSchema.parse({
      ...payload,
      data: [{ ...payload.data[0], category: null }],
    });
    expect(parsed.data[0]?.category).toEqual({
      id: null,
      name: null,
      slug: null,
    });
  });
  it("rejects incomplete aggregate responses instead of presenting missing counts as zero", () => {
    expect(overviewSchema.safeParse({ data: { total: 8 } }).success).toBe(
      false,
    );
  });
});
function repositoryWith(response: () => Promise<Response>) {
  const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(response);
  const client = createServerApiClient({
    baseUrl: () => "https://synthetic.test/api",
    fetch,
    normalizeApiBase: true,
  });
  return { fetch, client, repository: new DonationsRepository(client) };
}

describe("Donations permissions and shared integration", () => {
  it("only exposes implemented links to the real viewer permission and admins", () => {
    expect(
      getDashboardNavigation({ ...actor, dashboardPermissions: [] }),
    ).toEqual([]);
    for (const user of [
      actor,
      { ...actor, role: "admin" as const, dashboardPermissions: [] },
    ]) {
      const menu = getDashboardNavigation(user).find(
        (item) => item.id === "donations",
      );
      expect(menu?.children?.map((item) => item.href)).toEqual([
        "/dashboard/donations",
        "/dashboard/donations/projects",
        ...(user.role === "admin" ? ["/dashboard/donations/categories"] : []),
        ...(user.role === "admin" ? ["/dashboard/donations/donors"] : []),
        ...(user.role === "admin" ? ["/dashboard/donations/records"] : []),
      ]);
      expect(
        canAccessDashboardRoute(user, "/dashboard/donations/projects"),
      ).toBe(true);
    }
    expect(
      canAccessDashboardRoute(
        { ...actor, dashboardPermissions: [] },
        "/dashboard/donations/projects",
      ),
    ).toBe(false);
  });
  it("retains the existing admin navigation and supervisor isolation", () => {
    const admin = getDashboardNavigation({ ...actor, role: "admin" });
    for (const route of [
      "/dashboard",
      "/dashboard/articles",
      "/dashboard/reports",
      "/dashboard/supervisors",
    ])
      expect(admin.some((item) => item.href === route)).toBe(true);
    expect(getDashboardNavigation(actor).map((item) => item.id)).toEqual([
      "donations",
    ]);
  });
  it("accepts the new permission through the existing Laravel login and me contracts", async () => {
    const backendActor = {
      id: actor.id,
      name: actor.name,
      email: actor.email,
      role: actor.role,
      is_active: true,
      dashboard_permissions: actor.dashboardPermissions,
    };
    const { client } = repositoryWith(async () =>
      Response.json({
        message: "ok",
        actor: backendActor,
        token: "synthetic-test-token",
        token_type: "Bearer",
      }),
    );
    const auth = new BackendAuthRepository(client);
    expect(
      (await auth.login({ identity: actor.email, password: "synthetic" }))
        .admin,
    ).toEqual(actor);
    expect(await auth.getCurrentAdmin("synthetic-test-token")).toEqual(actor);
  });
});

describe("Authenticated read contracts", () => {
  it("uses only the Admin GET endpoint, no-store and the server token, with sanitized queries", async () => {
    const { repository, fetch } = repositoryWith(async () =>
      Response.json(payload),
    );
    expect(
      (
        await repository.list(
          {
            page: 2,
            status: "published",
            country_code: "eg",
            donation_project_category_id: 4,
            per_page: 200,
          },
          "synthetic-test-token",
        )
      ).success,
    ).toBe(true);
    const [url, options] = fetch.mock.calls[0]!;
    expect(String(url)).toBe(
      "https://synthetic.test/api/admin/donation-projects?page=2&per_page=100&donation_project_category_id=4&status=published&country_code=EG",
    );
    expect(options).toMatchObject({ method: "GET", cache: "no-store" });
    expect(new Headers(options?.headers).get("authorization")).toBe(
      "Bearer synthetic-test-token",
    );
    expect(String(url)).not.toContain("token");
    expect(options?.body).toBeUndefined();
  });
  it("never calls the backend without a session", async () => {
    const { repository, fetch } = repositoryWith(async () =>
      Response.json(payload),
    );
    expect(
      await createDonationsReadService(
        repository,
        async () => undefined,
      ).projects({}),
    ).toMatchObject({ success: false, error: { status: 401 } });
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each([401, 403, 503])("preserves upstream status %i", async (status) => {
    const { repository } = repositoryWith(async () =>
      Response.json({ message: "failed" }, { status }),
    );
    expect(await repository.list({}, "synthetic")).toMatchObject({
      success: false,
      error: { status },
    });
  });
  it("handles network unavailability without fake data", async () => {
    const { repository } = repositoryWith(async () => {
      throw new TypeError("offline");
    });
    expect(await repository.list({}, "synthetic")).toMatchObject({
      success: false,
      error: { code: "NETWORK_UNAVAILABLE" },
    });
  });
  it("rejects malformed responses and unsafe numeric money", async () => {
    for (const invalid of [
      { data: [] },
      {
        ...payload,
        data: [
          {
            ...payload.data[0],
            target_amount_minor: Number.MAX_SAFE_INTEGER + 1,
          },
        ],
      },
    ]) {
      const { repository } = repositoryWith(async () => Response.json(invalid));
      expect(await repository.list({}, "synthetic")).toMatchObject({
        success: false,
        error: { code: "INVALID_BACKEND_RESPONSE" },
      });
    }
  });
});

describe("Read-only views", () => {
  it("shows only verified paginator totals and never aggregates money across currencies", () => {
    const mixed = projectPageSchema.parse({
      ...payload,
      data: [...payload.data, { ...payload.data[0], id: 2, currency: "KWD" }],
    });
    const html = renderToStaticMarkup(
      <DonationsOverview
        total={apiSuccess(mixed)}
        published={apiSuccess(page)}
      />,
    );
    expect(html).toContain("إجمالي المشاريع");
    expect(html).toContain("المشاريع المنشورة");
    for (const unsupported of [
      "EGP",
      "KWD",
      "المحصل",
      "الاسترداد",
      "الحجوزات",
      "سجلات التبرعات",
    ])
      expect(html).not.toContain(unsupported);
  });
  it("renders an empty overview, without manufacturing financial zeros", () => {
    const empty = apiSuccess({
      ...page,
      data: [],
      meta: { ...page.meta, total: 0 },
    });
    const html = renderToStaticMarkup(
      <DonationsOverview total={empty} published={empty} />,
    );
    expect(html).toContain("لا توجد مشاريع تبرعات بعد");
    expect(html).not.toContain("EGP");
  });
  it("shows a failed count as unavailable and never as zero", () => {
    const failed = apiFailure("BACKEND_UNAVAILABLE", { status: 503 });
    const html = renderToStaticMarkup(
      <DonationsOverview total={failed} published={apiSuccess(page)} />,
    );
    expect(html).toContain("تعذر تحميل التبرعات");
    expect(html).not.toContain("إجمالي المشاريع");
    expect(
      renderToStaticMarkup(
        <DonationsOverview total={apiSuccess(page)} published={failed} />,
      ),
    ).toContain("تعذر تحميل التبرعات");
  });
  it.each([
    [401, "انتهت الجلسة"],
    [403, "غير مصرح"],
    [503, "تعذر تحميل"],
  ] as const)("labels status %i distinctly", (status, label) => {
    expect(
      renderToStaticMarkup(
        <DonationsFailure result={apiFailure("UNKNOWN_ERROR", { status })} />,
      ),
    ).toContain(label);
  });
  it("renders supported fields, separate currencies, filters and pagination without mutation actions", () => {
    const mixed = projectPageSchema.parse({
      ...payload,
      data: [...payload.data, { ...payload.data[0], id: 2, currency: "KWD" }],
    });
    const html = renderToStaticMarkup(
      <DonationsProjects
        paginator={mixed}
        query={{ status: "published", country_code: "EG" }}
      />,
    );
    for (const text of [
      "PRJ-TEST",
      "100.01 EGP",
      "5.01 EGP",
      "10.001 KWD",
      "0.501 KWD",
      "ui-responsive-table",
      "data-label=",
      "status=published&amp;country_code=EG&amp;page=3",
    ])
      expect(html).toContain(text);
    for (const text of [
      "تعديل",
      "حذف",
      "استرداد",
      'name="search"',
      "أنشئ",
      "created_at",
    ])
      expect(html).not.toContain(text);
    expect(html).toContain('name="donation_project_category_id"');
  });
  it("keeps pagination usable for empty out-of-range pages", () => {
    const html = renderToStaticMarkup(
      <DonationsProjects paginator={{ ...page, data: [] }} query={{}} />,
    );
    expect(html).toContain("لا توجد مشاريع مطابقة");
    expect(html).toContain("السابق");
    expect(html).not.toContain("<table");
  });
});

describe("Financial precision and filters", () => {
  it.each([
    [1234, "EGP", "12.34 EGP"],
    [1234, "JPY", "1,234 JPY"],
    [1234, "KWD", "1.234 KWD"],
    [1001, "BHD", "1.001 BHD"],
    [0, "EGP", "0.00 EGP"],
    ["9223372036854775807", "EGP", "92,233,720,368,547,758.07 EGP"],
  ] as const)("formats %s %s exactly", (amount, currency, expected) =>
    expect(formatDonationMoney(amount, currency)).toBe(expected),
  );
  it("rejects rounded or negative money", () => {
    for (const value of [Number.MAX_SAFE_INTEGER + 1, -1, 1.1, "1.2"])
      expect(() => formatDonationMoney(value, "EGP")).toThrow();
  });
  it("drops unsupported search/sort and invalid filters, preserves supported pagination", () => {
    expect(
      readProjectQuery({
        search: "anything",
        sort: "sql",
        status: "unknown",
        country_code: "Egypt",
        page: ["1", "2"],
        per_page: "0",
      }),
    ).toEqual({});
    const query = readProjectQuery({
      status: "draft",
      country_code: "eg",
      page: "2",
      per_page: "999",
      donation_project_category_id: "3",
    });
    expect(query).toEqual({
      status: "draft",
      country_code: "EG",
      page: 2,
      per_page: 100,
      donation_project_category_id: 3,
    });
    expect(projectsHref(query, 3)).toContain("page=3");
  });
  it("contains no write entry points in Donations runtime source", () => {
    function files(path: string): string[] {
      return readdirSync(path, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
          ? files(join(path, entry.name))
          : entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")
            ? [join(path, entry.name)]
            : [],
      );
    }
    const source = files(join(process.cwd(), "src/features/donations"))
      // Category CRUD is authorized in 03B-1; existing project/financial
      // runtime remains read-only; authorized category and project content/
      // lifecycle writes have their own strict DTO/route boundary tests.
      .filter(
        (file) =>
          !file.includes(`${sep}categories${sep}`) &&
          !file.includes(`${sep}projects${sep}`) &&
          !file.includes(`${sep}project-media${sep}`),
      )
      .filter((file) => !file.endsWith("test.tsx"))
      .map((file) => readFileSync(file, "utf8"))
      .join("\n");
    expect(source).not.toMatch(
      /method:\s*["'](?:POST|PUT|PATCH|DELETE)|["']use server["']|\/admin\/payments/,
    );
  });
});
