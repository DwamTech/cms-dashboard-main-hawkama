import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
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
import { projectBff } from "./projects-bff";
import { ProjectsRepository } from "./projects.repository";
import {
  projectCreatedResourceSchema,
  projectResourceSchema,
  projectWriteSchema,
  targetMinor,
  targetMajor,
  projectActions,
  actionStates,
  stateActions,
  type ProjectDetail,
} from "./projects.contracts";
import { cairoInstant, cairoWall } from "./projects.time";
import { ProjectForm } from "./projects-form";
import { ProjectDetailView } from "./projects-detail";
import { projectRequest } from "./projects.client";

export const fixture: ProjectDetail = {
  id: 1,
  uuid: "synthetic-project",
  reference: "PRJ-1",
  title: "مشروع تعليمي تجريبي",
  short_description: "وصف مختصر",
  description: "<script>alert(1)</script>",
  country_code: "EG",
  beneficiary_count: 10,
  category: { id: 2, name: "تصنيف تاريخي", slug: "old" },
  currency: "EGP",
  target_amount_minor: "9007199254740993",
  collected_amount_minor: "100",
  remaining_amount_minor: "9007199254740793",
  progress_percent: 0.1,
  status: "draft",
  financial_status: "open",
  cover_image: null,
  gallery_images: [],
  videos: [],
  acceptance_starts_at: "2026-11-01T10:00:00Z",
  acceptance_ends_at: "2027-11-01T10:00:00Z",
};
const values = { reference: "NEW-1", title: "عنوان", target_amount: "12.34" };
const actor = (
  grants: DashboardPermission[] = [],
  admin = false,
): AdminSummary => ({
  id: "1",
  name: "Fixture",
  email: "fixture@example.test",
  role: admin ? "admin" : "editor",
  isActive: true,
  dashboardPermissions: grants,
});
function setup(
  grants: DashboardPermission[] = ["donations.projects.manage"],
  response = () => Response.json({ data: fixture }),
  admin = false,
) {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockImplementation(async () => response());
  const auth = {
    getCurrentAdmin: vi.fn().mockResolvedValue(actor(grants, admin)),
  };
  const repository = new ProjectsRepository(
    createServerApiClient({
      baseUrl: () => "https://synthetic.test/api",
      normalizeApiBase: true,
      fetch,
    }),
  );
  return {
    fetch,
    deps: {
      token: "synthetic-token" as string | undefined,
      currency: "EGP" as string | undefined,
      auth,
      repository,
    },
  };
}
const req = (
  body?: unknown,
  method = "POST",
  origin = "https://dashboard.test",
) =>
  new Request("https://dashboard.test/api/donations/projects", {
    method,
    headers: { origin, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
afterEach(() => vi.unstubAllGlobals());
describe("Project exact write contracts", () => {
  it("keeps write routes limited to project POST/PATCH/lifecycle without DELETE or media handlers", () => {
    const routes = ["route.ts", "[id]/route.ts", "[id]/[action]/route.ts"].map(
      (file) =>
        readFileSync(resolve("src/app/api/donations/projects", file), "utf8"),
    );
    expect(
      routes.map((source) =>
        [...source.matchAll(/export async function (\w+)/g)].map(
          (match) => match[1],
        ),
      ),
    ).toEqual([["POST"], ["GET", "PATCH"], ["POST"]]);
    expect(routes.join("\n")).not.toMatch(
      /payments|refund|reconciliation|gallery|media|DELETE/,
    );
    const repository = readFileSync(
      resolve("src/features/donations/projects/projects.repository.ts"),
      "utf8",
    );
    expect(repository).not.toMatch(
      /\/site\/|\/payments|\/refund|\/reconciliation|\/media|method: "(?:DELETE|PUT)"/,
    );
    expect(repository).toContain('const base = "/admin/donation-projects"');
  });
  it.each([
    ["EGP", "0.01", "1"],
    ["JPY", "123", "123"],
    ["KWD", "12.345", "12345"],
    ["BHD", "0.001", "1"],
    ["USD", "90071992547409.93", "9007199254740993"],
  ])("converts %s %s without floating point", (currency, amount, minor) => {
    expect(targetMinor(amount!, currency!)).toBe(BigInt(minor!));
    expect(targetMinor(targetMajor(minor!, currency!), currency!)).toBe(
      BigInt(minor!),
    );
  });
  it.each([
    "0",
    "-1",
    "+1",
    "1e2",
    "NaN",
    "Infinity",
    "01",
    "1.",
    ".1",
    "1,000",
    "1.001",
    " 1",
    "١٠",
    "9223372036854776",
    "99999999999999999",
  ])("rejects invalid EGP target %s", (value) =>
    expect(() => targetMinor(value, "EGP")).toThrow(),
  );
  it("enforces PHP integer bounds and backend whole-digit bound", () => {
    expect(targetMinor("9223372036854775.807", "KWD")).toBe(
      BigInt("9223372036854775807"),
    );
    expect(() => targetMinor("9223372036854775.808", "KWD")).toThrow();
    expect(() => targetMinor("1.1", "JPY")).toThrow();
  });
  it.each(["reference", "title", "target_amount"])(
    "creation requires %s",
    (key) => {
      const body: Record<string, unknown> = { ...values };
      delete body[key];
      expect(projectWriteSchema("EGP", true).safeParse(body).success).toBe(
        false,
      );
    },
  );
  it("permits exact optional/null fields and Unicode limits", () =>
    expect(
      projectWriteSchema("EGP", true).parse({
        ...values,
        title: "😀".repeat(255),
        description: null,
        country_code: "sa",
        beneficiary_count: 0,
        donation_project_category_id: null,
      }),
    ).toMatchObject({
      country_code: "SA",
      description: null,
      beneficiary_count: 0,
    }));
  it.each([
    "currency",
    "collected_amount_minor",
    "reserved_amount_minor",
    "remaining_amount_minor",
    "status",
    "financial_status",
    "refund_amount_minor",
    "id",
    "uuid",
    "media",
  ])("rejects authored %s", (key) =>
    expect(
      projectWriteSchema("EGP", true).safeParse({ ...values, [key]: "1" })
        .success,
    ).toBe(false),
  );
  it("reference is not accepted in PATCH", () =>
    expect(
      projectWriteSchema("EGP", false).safeParse({ reference: "changed" })
        .success,
    ).toBe(false));
  it("currency uncertainty forbids targets but permits content PATCH", () => {
    expect(projectWriteSchema(undefined, true).safeParse(values).success).toBe(
      false,
    );
    expect(
      projectWriteSchema(undefined, false).safeParse({ target_amount: "1" })
        .success,
    ).toBe(false);
    expect(
      projectWriteSchema(undefined, false).parse({ title: "حفظ" }),
    ).toEqual({ title: "حفظ" });
  });
  it.each([
    { country_code: "ZZ" },
    { beneficiary_count: -1 },
    { beneficiary_count: 1.5 },
    { donation_project_category_id: 0 },
    { title: " " },
    { title: "x".repeat(256) },
    {
      acceptance_starts_at: "2026-01-02T00:00:00Z",
      acceptance_ends_at: "2026-01-01T00:00:00Z",
    },
  ])("rejects malformed content %j", (body) =>
    expect(projectWriteSchema("EGP", false).safeParse(body).success).toBe(
      false,
    ),
  );
  it("requires a resource envelope and safe financial values for detail", () => {
    expect(projectResourceSchema.safeParse(fixture).success).toBe(false);
    expect(
      projectResourceSchema.parse({ data: fixture }).data.target_amount_minor,
    ).toBe("9007199254740993");
    expect(
      projectResourceSchema.safeParse({
        data: { ...fixture, target_amount_minor: 9007199254740993 },
      }).success,
    ).toBe(false);
  });
  it("does not fabricate freshly inserted collection defaults", () => {
    const parsed = projectCreatedResourceSchema.parse({
      data: {
        ...fixture,
        collected_amount_minor: null,
        remaining_amount_minor: null,
        financial_status: null,
      },
    });
    expect(parsed.data).not.toHaveProperty("collected_amount_minor");
    expect(
      projectResourceSchema.safeParse({
        data: { ...fixture, collected_amount_minor: null },
      }).success,
    ).toBe(false);
  });
});
describe("Cairo date editing", () => {
  it.each([
    ["2026-01-01T12:00:00Z", "2026-01-01T14:00:00"],
    ["2026-07-01T12:00:00Z", "2026-07-01T15:00:00"],
  ])("roundtrips %s", (instant, wall) => {
    expect(cairoWall(instant!)).toBe(wall);
    expect(cairoInstant(wall!)).toBe(new Date(instant!).toISOString());
  });
  it.each([
    "2026-04-24T00:30",
    "2026-10-29T23:30",
    "2026-02-30T12:00",
    "not-a-date",
  ])("rejects nonexistent or ambiguous wall time %s", (value) =>
    expect(() => cairoInstant(value)).toThrow(),
  );
  it("keeps optional dates null", () => {
    expect(cairoWall(null)).toBe("");
    expect(cairoInstant("")).toBeNull();
  });
});
describe("Project current-session BFF boundaries", () => {
  it.each(
    [[], ["donations.projects.view"], ["donations.categories.manage"]].map(
      (grants) => ({ grants: grants as DashboardPermission[] }),
    ),
  )("denies writes for $grants before upstream", async ({ grants }) => {
    const { fetch, deps } = setup(grants);
    expect((await projectBff(req(values), "create", deps)).status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("manage alone cannot read", async () => {
    const { fetch, deps } = setup();
    expect(
      (await projectBff(req(undefined, "GET"), "detail", deps, "1")).status,
    ).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("view alone reads actual detail with a server token", async () => {
    const { fetch, deps } = setup(["donations.projects.view"]);
    expect(
      (await projectBff(req(undefined, "GET"), "detail", deps, "1")).status,
    ).toBe(200);
    expect(String(fetch.mock.calls[0]?.[0])).toBe(
      "https://synthetic.test/api/admin/donation-projects/1",
    );
    const init = fetch.mock.calls[0]?.[1];
    expect(new Headers(init?.headers).get("authorization")).toBe(
      "Bearer synthetic-token",
    );
    expect(init?.cache).toBe("no-store");
  });
  it("missing session does not query actor or projects", async () => {
    const { fetch, deps } = setup();
    deps.token = undefined;
    expect((await projectBff(req(values), "create", deps)).status).toBe(401);
    expect(deps.auth.getCurrentAdmin).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each(["https://evil.test", "null", "https://dashboard.test.evil.test"])(
    "denies unsafe origin %s",
    async (origin) => {
      const { fetch, deps } = setup();
      expect(
        (await projectBff(req(values, "POST", origin), "create", deps)).status,
      ).toBe(403);
      expect(fetch).not.toHaveBeenCalled();
      expect(deps.auth.getCurrentAdmin).not.toHaveBeenCalled();
    },
  );
  it("unknown currency blocks creation before upstream", async () => {
    const { fetch, deps } = setup();
    deps.currency = undefined;
    expect((await projectBff(req(values), "create", deps)).status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each(["../2", "0", "-1", "1/close", "abc"])(
    "rejects unsafe id %s",
    async (id) => {
      const { fetch, deps } = setup();
      expect(
        (await projectBff(req({ title: "حفظ" }), "update", deps, id)).status,
      ).toBe(404);
      expect(fetch).not.toHaveBeenCalled();
    },
  );
  it("unknown action and authored lifecycle fields never reach backend", async () => {
    const { fetch, deps } = setup();
    expect(
      (await projectBff(req({}), "transition", deps, "1", "delete")).status,
    ).toBe(404);
    expect(
      (
        await projectBff(
          req({ collected_amount_minor: 10 }),
          "transition",
          deps,
          "1",
          "publish",
        )
      ).status,
    ).toBe(422);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("malformed JSON is rejected", async () => {
    const { fetch, deps } = setup();
    const request = new Request(
      "https://dashboard.test/api/donations/projects",
      {
        method: "POST",
        headers: { origin: "https://dashboard.test" },
        body: "{",
      },
    );
    expect((await projectBff(request, "create", deps)).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("confirms only a 201 draft with exact configured target", async () => {
    const { fetch, deps } = setup(
      [],
      () =>
        Response.json(
          {
            data: {
              ...fixture,
              target_amount_minor: "1234",
              collected_amount_minor: null,
            },
          },
          { status: 201 },
        ),
      true,
    );
    expect((await projectBff(req(values), "create", deps)).status).toBe(201);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetch.mock.calls[0]?.[1]?.body as string)).toEqual(
      values,
    );
  });
  it.each([
    { status: 200, currency: "EGP", target: "1234", state: "draft" },
    { status: 201, currency: "KWD", target: "1234", state: "draft" },
    { status: 201, currency: "EGP", target: "9999", state: "draft" },
    { status: 201, currency: "EGP", target: "1234", state: "published" },
  ])("refuses inconsistent creation acknowledgement %j", async (row) => {
    const { deps } = setup(undefined, () =>
      Response.json(
        {
          data: {
            ...fixture,
            currency: row.currency,
            target_amount_minor: row.target,
            status: row.state,
          },
        },
        { status: row.status },
      ),
    );
    expect((await projectBff(req(values), "create", deps)).status).toBe(502);
  });
  it.each(projectActions)(
    "sends only exact %s endpoint with empty body",
    async (action) => {
      const { fetch, deps } = setup(undefined, () =>
        Response.json({ data: { ...fixture, status: actionStates[action] } }),
      );
      expect(
        (await projectBff(req({}), "transition", deps, "1", action)).status,
      ).toBe(200);
      expect(String(fetch.mock.calls[0]?.[0])).toBe(
        `https://synthetic.test/api/admin/donation-projects/1/${action}`,
      );
      expect(fetch.mock.calls[0]?.[1]?.body).toBe("{}");
    },
  );
  it.each([401, 403, 404, 409, 422, 503])(
    "preserves backend %i without retry or false success",
    async (status) => {
      const { fetch, deps } = setup(undefined, () =>
        Response.json(
          {
            message: "Denied",
            errors: {
              target_amount: ["Target is immutable after financial activity."],
            },
          },
          { status },
        ),
      );
      const response = await projectBff(
        req({ title: "حفظ" }),
        "update",
        deps,
        "1",
      );
      expect(response.status).toBe(status);
      expect((await response.json()).success).toBe(false);
      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );
  it("rejects unexpected lifecycle acknowledgement", async () => {
    const { deps } = setup();
    expect(
      (await projectBff(req({}), "transition", deps, "1", "publish")).status,
    ).toBe(502);
  });
  it("passes title PATCH without reference, target or historical category", async () => {
    const { fetch, deps } = setup();
    expect(
      (await projectBff(req({ title: "حفظ" }), "update", deps, "1")).status,
    ).toBe(200);
    expect(JSON.parse(fetch.mock.calls[0]?.[1]?.body as string)).toEqual({
      title: "حفظ",
    });
  });
  it("network failure produces unavailable and does not retry", async () => {
    const { fetch, deps } = setup();
    fetch.mockRejectedValue(new Error("offline"));
    expect(
      (await projectBff(req({}), "transition", deps, "1", "publish")).status,
    ).toBe(503);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
describe("Project presentation and browser adapter", () => {
  it("manage-only target PATCH cannot perform an unauthorized currency preflight", async () => {
    const { fetch, deps } = setup();
    expect(
      (await projectBff(req({ target_amount: "12.34" }), "update", deps, "1"))
        .status,
    ).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("historical currency mismatch is rejected before target mutation", async () => {
    const { fetch, deps } = setup(
      ["donations.projects.manage", "donations.projects.view"],
      () => Response.json({ data: { ...fixture, currency: "KWD" } }),
    );
    expect(
      (await projectBff(req({ target_amount: "12.34" }), "update", deps, "1"))
        .status,
    ).toBe(422);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]?.[1]?.method).toBe("GET");
  });
  it("matching current project currency permits an exact target PATCH", async () => {
    const { fetch, deps } = setup([
      "donations.projects.manage",
      "donations.projects.view",
    ]);
    fetch
      .mockResolvedValueOnce(Response.json({ data: fixture }))
      .mockResolvedValueOnce(
        Response.json({ data: { ...fixture, target_amount_minor: "1234" } }),
      );
    expect(
      (await projectBff(req({ target_amount: "12.34" }), "update", deps, "1"))
        .status,
    ).toBe(200);
    expect(fetch.mock.calls.map((call) => call[1]?.method)).toEqual([
      "GET",
      "PATCH",
    ]);
  });
  it.each([401, 403, 503])(
    "current-actor lookup failure %i prevents every project operation",
    async (status) => {
      const { fetch, deps } = setup();
      deps.auth.getCurrentAdmin.mockRejectedValue({ status });
      expect((await projectBff(req(values), "create", deps)).status).toBe(
        status,
      );
      expect(fetch).not.toHaveBeenCalled();
    },
  );
  it.each([
    ["draft", ["publish", "archive"]],
    ["published", ["pause", "close"]],
    ["paused", ["resume", "close"]],
    ["closed", ["archive"]],
    ["archived", []],
  ] as const)("offers contextual %s actions", (state, actions) =>
    expect(stateActions[state]).toEqual(actions),
  );
  it("viewer detail has exact money, escaped descriptions and no controls", () => {
    const html = renderToStaticMarkup(
      <ProjectDetailView initial={fixture} canManage={false} media={[]} />,
    );
    expect(html).toContain("90,071,992,547,409.93");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("/edit");
    expect(html).not.toContain("نشر المشروع");
    expect(html).not.toContain("صافي");
  });
  it("edit hydrates exact target and immutable reference", () => {
    const html = renderToStaticMarkup(
      <ProjectForm
        initial={fixture}
        currency="EGP"
        canView
        catalog={{ allowed: false, available: false, items: [] }}
      />,
    );
    expect(html).toContain('value="90071992547409.93"');
    expect(html).toMatch(/id="project-reference"[^>]*readOnly/);
    expect(html).toContain("تصنيف تاريخي");
  });
  it("unknown currency disables creation", () => {
    const html = renderToStaticMarkup(
      <ProjectForm
        currency={undefined}
        canView={false}
        catalog={{ allowed: false, available: false, items: [] }}
      />,
    );
    expect(html).toContain("لم يتم تأكيد");
    expect(html).toContain("<fieldset");
    expect(html).toMatch(/<fieldset[^>]*disabled/);
    expect(html).not.toContain('href="/dashboard/donations/projects"');
  });
  it("view/manage are independent route requirements", () => {
    const manage = actor(["donations.projects.manage"]),
      view = actor(["donations.projects.view"]);
    expect(
      canAccessDashboardRoute(manage, "/dashboard/donations/projects/new"),
    ).toBe(true);
    expect(
      canAccessDashboardRoute(manage, "/dashboard/donations/projects/1"),
    ).toBe(false);
    expect(
      canAccessDashboardRoute(view, "/dashboard/donations/projects/1"),
    ).toBe(true);
    expect(
      canAccessDashboardRoute(view, "/dashboard/donations/projects/1/edit"),
    ).toBe(false);
  });
  it("browser validates acknowledgement and uses fixed same-origin BFF", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        Response.json({ success: true, data: { data: fixture } }),
      );
    vi.stubGlobal("fetch", fetch);
    await expect(
      projectRequest("PATCH", 1, { title: "حفظ" }),
    ).resolves.toMatchObject({ id: 1 });
    expect(fetch).toHaveBeenCalledWith(
      "/api/donations/projects/1",
      expect.objectContaining({
        method: "PATCH",
        credentials: "same-origin",
        cache: "no-store",
      }),
    );
  });
  it("browser rejects a non201 creation without retry", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        Response.json({ success: true, data: { data: fixture } }),
      );
    vi.stubGlobal("fetch", fetch);
    await expect(
      projectRequest("POST", undefined, values),
    ).rejects.toMatchObject({ status: 502 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
