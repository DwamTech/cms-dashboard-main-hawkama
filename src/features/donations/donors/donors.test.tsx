import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { readFileSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";
vi.mock("server-only", () => ({}));
vi.mock("@/core/api/server-api-client", () => ({ serverApiClient: {} }));
import { createServerApiClient } from "@/core/api/server-api-client.core";
import { DonorsRepository } from "./donors.repository";
import {
  donorSchema,
  donorPageSchema,
  contributionPageSchema,
  donorQuery,
  donorHref,
  donorIdentifier,
  privacyStates,
} from "./donors.contracts";
import {
  DonorDirectory,
  DonorDetails,
  DonorContributions,
  DonorUnavailable,
} from "./donors-views";
import { getDashboardNavigation } from "@/shared/components/layout/dashboard-navigation";
import { canAccessDashboardRoute } from "@/core/authorization/dashboard-access";
import { proxy } from "@/proxy";
import type {
  AdminSummary,
  DashboardPermission,
} from "@/features/auth/domain/auth.contracts";
const donor = {
  id: 1,
  uuid: "synthetic-donor",
  name: "اسم عربي طويل ".repeat(16),
  email: "fixture@example.test",
  phone: "+201000000001",
  locale: "ar",
  privacy_state: "private" as const,
  email_verified_at: "2026-10-24T10:00:00Z",
  phone_verified_at: null,
  preferences: {
    email_consent: true,
    sms_consent: false,
    project_updates_consent: null,
    receipt_consent: false,
    consented_at: null,
    revoked_at: null,
  },
};
const meta = { current_page: 1, last_page: 2, per_page: 15, total: 16 };
const record = {
  reference: "DON-LONG-".repeat(10),
  amount_minor: "9007199254740993",
  currency: "EGP",
  status: "initiated",
  reservation_state: "active",
  created_at: "2026-10-24T10:00:00Z",
  is_public_anonymous: true,
  project: { title: "مشروع تعليمي", reference: "PRJ-1" },
  is_general: false,
};
const actor = (grants: DashboardPermission[], admin = false): AdminSummary => ({
  id: "42",
  name: "Fixture actor",
  email: "actor@example.test",
  role: admin ? "admin" : "reviewer",
  isActive: true,
  dashboardPermissions: grants,
});
function setup(
  response: () => Response = () => Response.json({ data: [donor], meta }),
) {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockImplementation(async () => response());
  return {
    fetch,
    repository: new DonorsRepository(
      createServerApiClient({
        baseUrl: () => "https://synthetic.test/api",
        normalizeApiBase: true,
        fetch,
      }),
    ),
  };
}
describe("Donor resource and query contracts", () => {
  it("requires actual resource pagination, strips private unconsumed metadata", () => {
    expect(
      donorPageSchema.safeParse({ data: [donor], current_page: 1 }).success,
    ).toBe(false);
    const parsed = donorPageSchema.parse({
      data: [{ ...donor, user_id: 42, email_hash: "secret" }],
      meta,
      links: { next: "https://evil.test" },
    });
    expect(parsed.data[0]).not.toHaveProperty("user_id");
    expect(parsed.data[0]).not.toHaveProperty("email_hash");
    expect(parsed).not.toHaveProperty("links");
  });
  it.each(Object.keys(privacyStates))(
    "accepts verified privacy %s",
    (privacy_state) =>
      expect(donorSchema.safeParse({ ...donor, privacy_state }).success).toBe(
        true,
      ),
  );
  it.each([
    { privacy_state: "anonymous" },
    { id: 0 },
    { id: Number.MAX_SAFE_INTEGER + 1 },
    { name: 42 },
    { email: [] },
    { phone_verified_at: "bad" },
    { preferences: { email_consent: "yes" } },
  ])("rejects malformed donor %j", (patch) =>
    expect(donorSchema.safeParse({ ...donor, ...patch }).success).toBe(false),
  );
  it("preserves null contacts, missing preferences and unknown consent", () => {
    const parsed = donorSchema.parse({
      ...donor,
      name: null,
      email: null,
      phone: null,
      preferences: undefined,
    });
    expect(parsed.name).toBeNull();
    expect(parsed.preferences).toBeUndefined();
    expect(
      donorSchema.parse(donor).preferences?.project_updates_consent,
    ).toBeNull();
  });
  it("allowlists bounded name and privacy filters only", () =>
    expect(
      donorQuery({
        search: "  اسم عربي  ",
        privacy_state: "private",
        page: "2",
        per_page: "25",
        email: "secret",
        sort: "name",
        donor_id: "5",
      }),
    ).toEqual({
      search: "اسم عربي",
      privacy_state: "private",
      page: 2,
      per_page: 25,
    }));
  it.each([
    { search: "x".repeat(101) },
    { search: "name\nsecret" },
    { search: ["one", "two"] },
    { privacy_state: ["private", "public_name"] },
    { privacy_state: "unknown" },
    { page: "-1" },
    { page: "1e3" },
    { page: "1000001" },
    { per_page: "101" },
  ])("omits invalid or conflicting query %j", (raw) =>
    expect(donorQuery(raw)).toEqual({}),
  );
  it("history accepts only pagination without forwarding donor search", () =>
    expect(
      donorQuery(
        { search: "name", privacy_state: "private", page: "2", per_page: "1" },
        true,
      ),
    ).toEqual({ page: 2, per_page: 1 }));
  it("builds internal encoded page links, never upstream URLs", () => {
    const href = donorHref(
      { search: "اسم & private", privacy_state: "private", per_page: 25 },
      2,
    );
    expect(href.startsWith("/dashboard/donations/donors?")).toBe(true);
    expect(
      new URL(href, "https://dashboard.test").searchParams.get("search"),
    ).toBe("اسم & private");
    expect(href).toContain("page=2");
  });
  it.each(["../1", "0", "-1", "01", "1?token=secret", "9007199254740993"])(
    "rejects unsafe route identifier %s",
    (value) => expect(donorIdentifier(value)).toBe(false),
  );
});
describe("Fixed authenticated read repository", () => {
  it("uses actual donor Admin GET, no-store and server token", async () => {
    const { repository, fetch } = setup();
    expect(
      (
        await repository.list(
          { page: 2, per_page: 25, search: "اسم", privacy_state: "private" },
          "synthetic-token",
        )
      ).success,
    ).toBe(true);
    const [url, init] = fetch.mock.calls[0]!;
    expect(String(url)).toContain("https://synthetic.test/api/admin/donors?");
    expect(new URL(String(url)).searchParams.get("search")).toBe("اسم");
    expect(init?.method).toBe("GET");
    expect(init?.cache).toBe("no-store");
    expect(new Headers(init?.headers).get("authorization")).toBe(
      "Bearer synthetic-token",
    );
  });
  it("validates actual donor detail resource", async () => {
    const { repository, fetch } = setup(() => Response.json({ data: donor }));
    expect((await repository.detail("1", "token")).success).toBe(true);
    expect(String(fetch.mock.calls[0]?.[0])).toBe(
      "https://synthetic.test/api/admin/donors/1",
    );
  });
  it("rejects a detail resource for a different donor", async () => {
    const { repository } = setup(() =>
      Response.json({ data: { ...donor, id: 2 } }),
    );
    expect((await repository.detail("1", "token")).success).toBe(false);
  });
  it("rejects unsafe paginator integers", () => {
    expect(
      donorPageSchema.safeParse({
        data: [],
        meta: { ...meta, current_page: Number.MAX_SAFE_INTEGER + 1 },
      }).success,
    ).toBe(false);
    expect(
      donorPageSchema.safeParse({
        data: [],
        meta: { ...meta, last_page: Number.MAX_SAFE_INTEGER + 1 },
      }).success,
    ).toBe(false);
  });
  it("uses only donor-scoped history and retains exact large amount strings", async () => {
    const { repository, fetch } = setup(() =>
      Response.json({ data: [record], meta }),
    );
    const result = await repository.contributions("1", { page: 2 }, "token");
    expect(result.success && result.data.data[0]?.amount_minor).toBe(
      "9007199254740993",
    );
    expect(String(fetch.mock.calls[0]?.[0])).toBe(
      "https://synthetic.test/api/admin/donors/1/contributions?page=2",
    );
  });
  it("repository rejects invalid donor paths without fetch", async () => {
    const { repository, fetch } = setup();
    expect((await repository.detail("../1", "token")).success).toBe(false);
    expect((await repository.contributions("0", {}, "token")).success).toBe(
      false,
    );
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each([401, 403, 404, 422, 503])(
    "preserves upstream %i without interpreting body as UI data",
    async (status) => {
      const { repository } = setup(() =>
        Response.json(
          { message: "Private backend failure", email: "secret@example.test" },
          { status },
        ),
      );
      expect(await repository.list({}, "token")).toMatchObject({
        success: false,
        error: { status },
      });
    },
  );
  it("normalizes network failures with no body/secret logging", async () => {
    const { repository, fetch } = setup();
    fetch.mockRejectedValue(new Error("offline"));
    expect((await repository.list({}, "token")).success).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("rejects unsafe numeric financial payloads instead of rounding", async () => {
    const { repository } = setup(() =>
      Response.json({
        data: [{ ...record, amount_minor: Number.MAX_SAFE_INTEGER + 1 }],
        meta,
      }),
    );
    expect((await repository.contributions("1", {}, "token")).success).toBe(
      false,
    );
  });
});
describe("Private server-rendered donor views", () => {
  it("directory minimizes contact data and supports long names/privacy/page links", () => {
    const html = renderToStaticMarkup(
      <DonorDirectory
        page={{ data: [donor], meta }}
        query={{ search: "اسم" }}
      />,
    );
    expect(html).toContain(donor.name);
    expect(html).toContain("خاص");
    expect(html).not.toContain(donor.email);
    expect(html).not.toContain(donor.phone);
    expect(html).toContain("معلومات الاتصال");
    expect(html).toContain("page=2");
    expect(html).toContain('data-label="المتبرع"');
  });
  it("shows contact only in authorized detail and consent accurately", () => {
    const html = renderToStaticMarkup(
      <DonorDetails donor={donor} canViewContributions={false} />,
    );
    expect(html).toContain(donor.email);
    expect(html).toContain("موافق");
    expect(html).toContain("غير موافق");
    expect(html).toContain("غير متاح");
    expect(html).not.toContain("/contributions");
    expect(html).not.toContain("mailto:");
    expect(html).not.toContain("tel:");
  });
  it("guest-shaped record with no contacts does not invent an account relationship", () => {
    const html = renderToStaticMarkup(
      <DonorDetails
        donor={{
          ...donor,
          name: null,
          email: null,
          phone: null,
          preferences: null,
        }}
        canViewContributions
      />,
    );
    expect(html).toContain("غير متاح");
    expect(html).toContain("ارتباط السجل بحساب مستخدم غير متاح");
    expect(html).not.toContain("حساب موثق");
  });
  it("history displays exact mixed currencies, general contribution and anonymous flag without totals or detail links", () => {
    const history = contributionPageSchema.parse({
      data: [
        record,
        {
          ...record,
          reference: "DON-GENERAL",
          currency: "KWD",
          amount_minor: "12345",
          is_general: true,
          project: null,
          reservation_state: "none",
          status: "confirmed",
        },
      ],
      meta,
    });
    const html = renderToStaticMarkup(
      <DonorContributions donor={donor} history={history} query={{}} />,
    );
    expect(html).toContain("90,071,992,547,409.93 EGP");
    expect(html).toContain("12.345 KWD");
    expect(html).toContain("تبرع عام");
    expect(html).toContain("مجهول للعامة");
    expect(html).toContain("التبرع: طلب مبدئي");
    expect(html).toContain("الحجز: نشط");
    expect(html).not.toContain(
      `href="/dashboard/donations/donors/1/contributions/${record.reference}`,
    );
    expect(html).not.toContain("receipt");
    expect(html).not.toContain("إجمالي المبالغ");
  });
  it("empty results retain pagination, and unavailable output does not expose errors", () => {
    const html = renderToStaticMarkup(
      <DonorContributions
        donor={donor}
        history={{ data: [], meta: { ...meta, current_page: 3, last_page: 2 } }}
        query={{}}
      />,
    );
    expect(html).toContain("لا توجد مساهمات");
    expect(html).toContain("السابق");
    expect(renderToStaticMarkup(<DonorUnavailable />)).not.toContain("stack");
  });
});
describe("Independent navigation and privacy boundaries", () => {
  it.each([
    { grants: ["donations.donors.view"], directory: true, history: false },
    { grants: ["donations.donations.view"], directory: false, history: false },
    {
      grants: ["donations.donors.view", "donations.donations.view"],
      directory: true,
      history: true,
    },
    { grants: ["donations.donors.manage"], directory: false, history: false },
    { grants: [], directory: false, history: false },
  ])("keeps grants independent $grants", ({ grants, directory, history }) => {
    const user = actor(grants as DashboardPermission[]),
      menu = getDashboardNavigation(user).find(
        (item) => item.id === "donations",
      );
    expect(canAccessDashboardRoute(user, "/dashboard/donations/donors")).toBe(
      directory,
    );
    expect(
      canAccessDashboardRoute(
        user,
        "/dashboard/donations/donors/1/contributions",
      ),
    ).toBe(history);
    expect(
      menu?.children?.some(
        (item) => item.href === "/dashboard/donations/donors",
      ) ?? false,
    ).toBe(directory);
    expect(canAccessDashboardRoute(user, "/dashboard/donations/projects")).toBe(
      false,
    );
    if (directory) expect(menu?.href).toBe("/dashboard/donations/donors");
  });
  it("ordinary admin retains all existing destinations", () => {
    const user = actor([], true);
    expect(
      canAccessDashboardRoute(
        user,
        "/dashboard/donations/donors/1/contributions",
      ),
    ).toBe(true);
    expect(
      getDashboardNavigation(user)
        .find((item) => item.id === "donations")
        ?.children?.map((item) => item.href),
    ).toEqual([
      "/dashboard/donations",
      "/dashboard/donations/projects",
      "/dashboard/donations/categories",
      "/dashboard/donations/donors",
      "/dashboard/donations/records",
    ]);
  });
  it("authenticated donor responses have private no-store, noindex and no-referrer headers", () => {
    const response = proxy(
      new NextRequest(
        "https://dashboard.test/dashboard/donations/donors?search=synthetic-name",
        { headers: { cookie: "cms_session=synthetic-token" } },
      ),
    );
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  });
  it("guest redirect drops donor query rather than copying private name into login", () => {
    const response = proxy(
      new NextRequest(
        "https://dashboard.test/dashboard/donations/donors?search=synthetic-name",
      ),
    );
    const url = new URL(response.headers.get("location")!);
    expect(url.searchParams.get("next")).toBe("/dashboard/donations/donors");
    expect(url.href).not.toContain("synthetic-name");
  });
  it("donor runtime has no client data store, telemetry, mutations or unsupported APIs", () => {
    const files = readdirSync(resolve("src/features/donations/donors")).filter(
      (file) => /\.tsx?$/.test(file) && !file.endsWith("test.tsx"),
    );
    const source = files
      .map((file) =>
        readFileSync(
          join(resolve("src/features/donations/donors"), file),
          "utf8",
        ),
      )
      .join("\n");
    expect(source).not.toMatch(
      /localStorage|sessionStorage|console\.|captureException|analytics|["']use client["']|method:\s*["'](?:POST|PUT|PATCH|DELETE)|\/site\/|\/admin\/donations|donation-receipts|\/receipts/,
    );
    const layout = readFileSync(
      resolve("src/app/(protected)/dashboard/donations/donors/layout.tsx"),
      "utf8",
    );
    expect(layout).toContain('"force-dynamic"');
    expect(layout).toContain("index: false");
    expect(layout).toContain("revalidate = 0");
  });
});
