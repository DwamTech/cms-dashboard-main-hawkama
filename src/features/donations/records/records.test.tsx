import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
vi.mock("server-only", () => ({}));
vi.mock("@/core/api/server-api-client", () => ({ serverApiClient: {} }));
import { createServerApiClient } from "@/core/api/server-api-client.core";
import { RecordsRepository } from "./records.repository";
import {
  recordSchema,
  recordsPage,
  parseRecordQuery,
  recordsHref,
  safeDonorLocator,
  donationStates,
  reservationStates,
} from "./records.contracts";
import {
  RecordDetails,
  RecordsList,
  RecordFilters,
  RecordsUnavailable,
} from "./records-views";
import { contributionPageSchema } from "../donors/donors.contracts";
import { DonorContributions } from "../donors/donors-views";
import { canAccessDashboardRoute } from "@/core/authorization/dashboard-access";
import { getDashboardNavigation } from "@/shared/components/layout/dashboard-navigation";
import { proxy } from "@/proxy";
import type {
  AdminSummary,
  DashboardPermission,
} from "@/features/auth/domain/auth.contracts";
const record = {
  id: "9007199254740993",
  donor_id: "42",
  reference: "DON-SYNTHETIC",
  amount_minor: "9007199254740993",
  currency: "EGP",
  status: "initiated",
  reservation_state: "active",
  created_at: "2026-10-24T09:00:00Z",
  is_public_anonymous: true,
  project: {
    reference: "PRJ-SYNTHETIC",
    title: "مشروع تعليمي طويل ".repeat(20),
  },
  is_general: false,
};
const meta = { current_page: 1, last_page: 2, per_page: 15, total: 20 };
const actor = (grants: DashboardPermission[], admin = false): AdminSummary => ({
  id: "42",
  role: admin ? "admin" : "reviewer",
  name: "Fixture",
  email: "actor@example.test",
  isActive: true,
  dashboardPermissions: grants,
});
function setup(payload: unknown = { data: [record], meta }, status = 200) {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValue(Response.json(payload, { status }));
  const repository = new RecordsRepository(
    createServerApiClient({
      baseUrl: () => "https://synthetic.test/api",
      normalizeApiBase: true,
      fetch,
    }),
  );
  return { repository, fetch };
}
describe("Admin record contracts", () => {
  it("accepts exact decimal strings and strips unknown private fields and upstream links", () => {
    const result = recordsPage.parse({
      data: [{ ...record, email: "secret", payment: { secret: "secret" } }],
      meta,
      links: { next: "https://evil.test" },
    });
    expect(result.data[0]?.id).toBe(record.id);
    expect(result.data[0]?.amount_minor).toBe(record.amount_minor);
    expect(result.data[0]).not.toHaveProperty("email");
    expect(result.data[0]).not.toHaveProperty("payment");
    expect(result).not.toHaveProperty("links");
  });
  it.each([
    { id: 1 },
    { id: "01" },
    { id: "0" },
    { id: "1e3" },
    { id: "../1" },
    { id: "10000000000000000000" },
    { donor_id: 42 },
    { donor_id: "0" },
    { amount_minor: 123 },
    { amount_minor: 9007199254740992 },
    { amount_minor: "0" },
    { amount_minor: "-1" },
    { amount_minor: "1.23" },
    { amount_minor: "1e3" },
    { amount_minor: "18446744073709551616" },
    { currency: "egp" },
    { created_at: "bad" },
    { reference: undefined },
    { is_public_anonymous: null },
    { status: "" },
  ])("rejects malformed response %j without rounding", (patch) =>
    expect(recordSchema.safeParse({ ...record, ...patch }).success).toBe(false),
  );
  it("supports actual null timestamp/project and unsigned maximum amount", () =>
    expect(
      recordSchema.parse({
        ...record,
        project: null,
        created_at: null,
        amount_minor: "18446744073709551615",
      }).amount_minor,
    ).toBe("18446744073709551615"));
  it("requires resource meta and bounded safe paginator numbers", () => {
    expect(recordsPage.safeParse({ data: [], current_page: 1 }).success).toBe(
      false,
    );
    expect(
      recordsPage.safeParse({
        data: [],
        meta: { ...meta, current_page: 10001 },
      }).success,
    ).toBe(false);
    expect(
      recordsPage.safeParse({
        data: [],
        meta: { ...meta, total: Number.MAX_SAFE_INTEGER + 1 },
      }).success,
    ).toBe(false);
    expect(
      recordsPage.safeParse({
        data: [record, record],
        meta: { ...meta, per_page: 1 },
      }).success,
    ).toBe(false);
  });
});
describe("Strict UTC filters", () => {
  it.each(Object.keys(donationStates))("supports status %s", (status) =>
    expect(parseRecordQuery({ status }).invalid).toBe(false),
  );
  it.each(Object.keys(reservationStates))(
    "supports reservation %s",
    (reservation_state) =>
      expect(parseRecordQuery({ reservation_state }).invalid).toBe(false),
  );
  it("preserves exact identifiers, currency/reference and inclusive UTC date labels without conversion", () => {
    const raw = {
      project_id: "9223372036854775807",
      donor_id: "9007199254740993",
      currency: "KWD",
      reference: "DON-Exact_1",
      date_from: "2026-10-24",
      date_to: "2026-10-24",
      page: "10000",
      per_page: "100",
    };
    expect(parseRecordQuery(raw)).toMatchObject({ invalid: false, query: raw });
    const html = renderToStaticMarkup(
      <RecordFilters values={raw} invalid={false} />,
    );
    expect(html).toContain("UTC");
    expect(html).toContain("366");
    expect(html).toContain("مطابق");
    expect(html).not.toContain('name="page"');
  });
  it.each([
    { page: "10001" },
    { per_page: "101" },
    { page: "1e3" },
    { status: "paid" },
    { reservation_state: "settled" },
    { currency: "egp" },
    { project_id: "9223372036854775808" },
    { donor_id: "01" },
    { reference: "%don%" },
    { reference: "x".repeat(65) },
    { date_from: "2026-02-30", date_to: "2026-03-02" },
    { date_from: "2026-01-01" },
    { date_to: "2026-01-01" },
    { date_from: "2026-10-24", date_to: "2026-10-23" },
    { date_from: "2024-01-01", date_to: "2026-01-01" },
    { status: ["initiated", "confirmed"] },
    { donor_id: ["1", "2"] },
    { sort: "id" },
    { email: "private" },
  ])("fails closed on invalid/conflicting filters %j", (raw) =>
    expect(parseRecordQuery(raw).invalid).toBe(true),
  );
  it("allows 366 day difference including leap years, but rejects 367", () => {
    expect(
      parseRecordQuery({ date_from: "2024-01-01", date_to: "2025-01-01" })
        .invalid,
    ).toBe(false);
    expect(
      parseRecordQuery({ date_from: "2024-01-01", date_to: "2025-01-02" })
        .invalid,
    ).toBe(true);
  });
  it("omits blank form controls and builds only internal encoded pagination", () => {
    expect(
      parseRecordQuery({ status: "", currency: "", per_page: "15" }),
    ).toMatchObject({ query: { per_page: "15" }, invalid: false });
    const href = recordsHref(
      { reference: "DON-Exact", currency: "KWD", page: "1" },
      2,
    );
    expect(href).toBe(
      "/dashboard/donations/records?reference=DON-Exact&currency=KWD&page=2",
    );
  });
});
describe("Fixed authenticated records repository", () => {
  it("uses only Admin GET with token/no-store and exact query values", async () => {
    const { repository, fetch } = setup();
    await repository.list(
      {
        donor_id: "9007199254740993",
        date_from: "2026-10-24",
        date_to: "2026-10-24",
      },
      "fixture-token",
    );
    const [url, init] = fetch.mock.calls[0]!;
    expect(new URL(String(url)).pathname).toBe("/api/admin/donations");
    expect(new URL(String(url)).searchParams.get("donor_id")).toBe(
      "9007199254740993",
    );
    expect(init?.method).toBe("GET");
    expect(init?.cache).toBe("no-store");
    expect(new Headers(init?.headers).get("authorization")).toBe(
      "Bearer fixture-token",
    );
  });
  it("retains the exact id in the detail path and checks returned identity", async () => {
    const { repository, fetch } = setup({ data: record });
    expect((await repository.detail(record.id, "token")).success).toBe(true);
    expect(String(fetch.mock.calls[0]?.[0])).toBe(
      `https://synthetic.test/api/admin/donations/${record.id}`,
    );
    expect(
      (
        await setup({ data: { ...record, id: "2" } }).repository.detail(
          record.id,
          "token",
        )
      ).success,
    ).toBe(false);
  });
  it("uses scoped paths and verifies both parent and child in acknowledgement", async () => {
    const { repository, fetch } = setup({ data: record });
    expect((await repository.scoped("42", record.id, "token")).success).toBe(
      true,
    );
    expect(String(fetch.mock.calls[0]?.[0])).toContain(
      `/admin/donors/42/contributions/${record.id}`,
    );
    expect(
      (
        await setup({ data: { ...record, donor_id: "2" } }).repository.scoped(
          "42",
          record.id,
          "token",
        )
      ).success,
    ).toBe(false);
  });
  it.each(["0", "01", "../1", "10000000000000000000", "DON-SYNTHETIC"])(
    "rejects invalid path %s without request",
    async (id) => {
      const { repository, fetch } = setup();
      await repository.detail(id, "token");
      expect(fetch).not.toHaveBeenCalled();
    },
  );
  it.each([401, 403, 404, 422, 503])(
    "retains error status %s with no retry",
    async (status) => {
      const { repository, fetch } = setup(
        { message: "private backend details" },
        status,
      );
      expect(await repository.list({}, "token")).toMatchObject({
        success: false,
        error: { status },
      });
      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );
  it("handles network failures and invalid acknowledgements", async () => {
    const { repository, fetch } = setup();
    fetch.mockRejectedValue(new Error("private failure"));
    expect((await repository.list({}, "token")).success).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(
      (await setup({ data: record }, 201).repository.detail(record.id, "token"))
        .success,
    ).toBe(false);
    expect(
      (
        await setup({
          data: [{ ...record, amount_minor: 123 }],
          meta,
        }).repository.list({}, "token")
      ).success,
    ).toBe(false);
  });
});
describe("Record financial presentation and privacy", () => {
  it("renders exact mixed currencies and actual status with no sums or settlement inference", () => {
    const data = [
      record,
      ...["KWD", "BHD", "JPY"].map((currency) => ({
        ...record,
        id: currency === "JPY" ? "4" : currency === "BHD" ? "3" : "2",
        amount_minor: "12345",
        currency,
        project: null,
        is_general: true,
      })),
    ];
    const html = renderToStaticMarkup(
      <RecordsList page={{ data, meta }} query={{ currency: "EGP" }} />,
    );
    expect(html).toContain("90,071,992,547,409.93 EGP");
    expect(html).toContain("12.345 KWD");
    expect(html).toContain("12.345 BHD");
    expect(html).toContain("12,345 JPY");
    expect(html).toContain("لا يثبت تسوية");
    expect(html).toContain("القاهرة");
    expect(html).toContain("التبرع: طلب مبدئي");
    expect(html).toContain("الحجز: نشط");
    expect(html).not.toContain("إجمالي المبالغ");
  });
  it.each([false, true])(
    "donor link needs independent authority %s",
    (allowed) => {
      const html = renderToStaticMarkup(
        <RecordDetails record={record} canViewDonor={allowed} />,
      );
      expect(html.includes("/dashboard/donations/donors/42")).toBe(allowed);
      expect(html).toContain("مجهول للعامة");
      expect(html).not.toMatch(/mailto:|tel:|receipt|refund|<button/);
    },
  );
  it("hides donor links when existing donor route cannot represent the id exactly", () => {
    expect(safeDonorLocator("9007199254740991")).toBe(true);
    expect(safeDonorLocator("9007199254740992")).toBe(false);
    const html = renderToStaticMarkup(
      <RecordDetails
        record={{ ...record, donor_id: record.id }}
        canViewDonor
      />,
    );
    expect(html).not.toContain(`/dashboard/donations/donors/${record.id}`);
  });
  it("distinguishes missing project from general, null timestamp and unknown future state", () => {
    const html = renderToStaticMarkup(
      <RecordDetails
        record={{
          ...record,
          project: null,
          created_at: null,
          status: "future_state",
        }}
        canViewDonor={false}
      />,
    );
    expect(html).toContain("بيانات المشروع غير متاحة");
    expect(html).not.toContain("تبرع عام");
    expect(html).toContain("future_state");
    expect(html).toContain("—");
  });
  it("empty/out-of-range pages retain first/previous navigation and authoritative total", () => {
    const html = renderToStaticMarkup(
      <RecordsList
        page={{ data: [], meta: { ...meta, current_page: 999 } }}
        query={{ currency: "KWD" }}
      />,
    );
    expect(html).toContain("لا توجد سجلات");
    expect(html).toContain("الصفحة الأولى");
    expect(html).toContain("currency=KWD");
  });
  it("legacy history has no fabricated link, new Admin locator creates only scoped navigation", () => {
    const old = { ...record, id: undefined, donor_id: undefined };
    const donor = { id: 42, name: "Fixture" };
    const legacy = renderToStaticMarkup(
      <DonorContributions
        donor={donor}
        history={contributionPageSchema.parse({ data: [old], meta })}
        query={{}}
      />,
    );
    expect(legacy).not.toContain(`/contributions/${record.id}`);
    const modern = renderToStaticMarkup(
      <DonorContributions
        donor={donor}
        history={contributionPageSchema.parse({ data: [record], meta })}
        query={{}}
      />,
    );
    expect(modern).toContain(`/donors/42/contributions/${record.id}`);
    expect(modern).not.toContain("/contributions/DON-");
  });
  it("failure and validation output uses generic guidance", () => {
    expect(renderToStaticMarkup(<RecordsUnavailable rejected />)).toContain(
      "تعذر تطبيق التصفية",
    );
    expect(
      renderToStaticMarkup(<RecordFilters values={{}} invalid />),
    ).toContain('role="alert"');
  });
});
describe("Records independent navigation and privacy boundaries", () => {
  it.each([
    ["donations.donations.view", true],
    ["donations.donors.view", false],
    ["donations.projects.view", false],
    ["donations.projects.manage", false],
    ["donations.donors.manage", false],
    ["donations.reconciliation.view", false],
    ["donations.reconciliation.decide", false],
  ] as const)("requires exact grant %s", (permission, allowed) => {
    const user = actor([permission]);
    expect(canAccessDashboardRoute(user, "/dashboard/donations/records")).toBe(
      allowed,
    );
    expect(
      canAccessDashboardRoute(
        user,
        `/dashboard/donations/records/${record.id}`,
      ),
    ).toBe(allowed);
    const menu = getDashboardNavigation(user).find(
      (item) => item.id === "donations",
    );
    expect(
      menu?.children?.some((item) => item.id === "donations-records") ?? false,
    ).toBe(allowed);
    if (allowed) expect(menu?.href).toBe("/dashboard/donations/records");
  });
  it("admin sees records and scoped identity routes still need both grants", () => {
    expect(
      canAccessDashboardRoute(actor([], true), "/dashboard/donations/records"),
    ).toBe(true);
    expect(
      canAccessDashboardRoute(
        actor(["donations.donors.view"]),
        `/dashboard/donations/donors/42/contributions/${record.id}`,
      ),
    ).toBe(false);
  });
  it("marks financial responses private and strips filters from guest login callback", () => {
    const response = proxy(
      new NextRequest(
        "https://dashboard.test/dashboard/donations/records?reference=DON-PRIVATE",
        { headers: { cookie: "cms_session=fixture" } },
      ),
    );
    expect(response.headers.get("cache-control")).toContain("private");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
    const guest = proxy(
      new NextRequest(
        "https://dashboard.test/dashboard/donations/records?reference=DON-PRIVATE",
      ),
    );
    expect(guest.headers.get("location")).not.toContain("DON-PRIVATE");
  });
  it("runtime has no browser data store, financial writes, telemetry, tokens in props or receipt shortcuts", () => {
    const source = readdirSync(resolve("src/features/donations/records"))
      .filter((file) => /\.tsx?$/.test(file) && !file.endsWith("test.tsx"))
      .map((file) =>
        readFileSync(resolve("src/features/donations/records", file), "utf8"),
      )
      .join("\n");
    expect(source).not.toMatch(
      /localStorage|sessionStorage|console\.|analytics|captureException|method:\s*["'](?:POST|PUT|PATCH|DELETE)|\/donation-receipts|\/site\//,
    );
    const layout = readFileSync(
      resolve("src/app/(protected)/dashboard/donations/records/layout.tsx"),
      "utf8",
    );
    expect(layout).toContain("force-dynamic");
    expect(layout).toContain("index: false");
    expect(layout).toContain("revalidate = 0");
  });
});
