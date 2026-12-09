import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  env: {
    TOURISTMECCA_ENABLED: false,
    BINQASIM_SUPPORT_DEPLOYMENT: undefined as string | undefined,
  },
  runtimeManaged: true,
  modules: { programs: true, library: true },
  context: vi.fn(),
  request: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/core/env/server", () => ({ serverEnv: mocks.env }));
vi.mock("@/server/modules/dashboard-modules", () => ({
  refreshDashboardModules: async () => mocks.modules,
  dashboardModuleMetadata: () => ({ runtime_managed: mocks.runtimeManaged }),
}));
vi.mock("@/server/auth-bff/route-context", () => ({
  createAuthBffRequestContext: mocks.context,
}));
vi.mock("@/core/api/server-api-client", () => ({
  serverApiClient: { request: mocks.request },
}));

import * as collection from "@/app/api/content-pages/[section]/route";
import * as item from "@/app/api/content-pages/[section]/[id]/route";

const origin = "https://dashboard.test";
const request = (path: string, init?: RequestInit) =>
  new Request(origin + "/api/content-pages/" + path, init);
const context = (section: string) => ({ params: Promise.resolve({ section }) });
const itemContext = (section: string, id: string) => ({
  params: Promise.resolve({ section, id }),
});

describe("section page route handlers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.env.TOURISTMECCA_ENABLED = false;
    mocks.env.BINQASIM_SUPPORT_DEPLOYMENT = undefined;
    mocks.runtimeManaged = true;
    mocks.modules = { programs: true, library: true };
    mocks.context.mockReturnValue({ token: "test-session" });
    mocks.request.mockResolvedValue({ success: true, data: { data: [] } });
  });

  it.each([
    {
      name: "shared programs",
      runtime: true,
      tourist: false,
      deployment: undefined,
      section: "programs",
      enabled: true,
      expected: 200,
    },
    {
      name: "shared publications",
      runtime: true,
      tourist: false,
      deployment: undefined,
      section: "publications",
      enabled: true,
      expected: 200,
    },
    {
      name: "disabled programs",
      runtime: true,
      tourist: true,
      deployment: undefined,
      section: "programs",
      enabled: false,
      expected: 404,
    },
    {
      name: "disabled library",
      runtime: true,
      tourist: false,
      deployment: undefined,
      section: "publications",
      enabled: false,
      expected: 404,
    },
    {
      name: "legacy Tourist Mecca",
      runtime: false,
      tourist: true,
      deployment: undefined,
      section: "programs",
      enabled: true,
      expected: 200,
    },
    {
      name: "legacy shared site",
      runtime: false,
      tourist: false,
      deployment: undefined,
      section: "programs",
      enabled: true,
      expected: 404,
    },
    {
      name: "legacy Bin Qasim",
      runtime: false,
      tourist: true,
      deployment: "binqasim",
      section: "publications",
      enabled: true,
      expected: 404,
    },
    {
      name: "unsupported section",
      runtime: true,
      tourist: true,
      deployment: undefined,
      section: "unknown",
      enabled: true,
      expected: 404,
    },
  ] as const)(
    "honors the $name gate",
    async ({ runtime, tourist, deployment, section, enabled, expected }) => {
      mocks.runtimeManaged = runtime;
      mocks.env.TOURISTMECCA_ENABLED = tourist;
      mocks.env.BINQASIM_SUPPORT_DEPLOYMENT = deployment;
      mocks.modules[section === "publications" ? "library" : "programs"] =
        enabled;

      const response = await collection.GET(request(section), context(section));

      expect(response.status).toBe(expected);
      if (expected === 200) {
        expect(mocks.request).toHaveBeenCalledWith(
          "/admin/content-pages/" + section,
          expect.objectContaining({
            method: "GET",
            authorization: "Bearer test-session",
          }),
        );
      } else {
        expect(mocks.request).not.toHaveBeenCalled();
      }
    },
  );

  it("retains authentication and origin requirements", async () => {
    mocks.context.mockReturnValueOnce({});
    expect(
      (await item.GET(request("programs/5"), itemContext("programs", "5")))
        .status,
    ).toBe(401);
    const response = await item.PATCH(
      request("programs/5", {
        method: "PATCH",
        headers: { Origin: "https://unrelated.test" },
        body: "{}",
      }),
      itemContext("programs", "5"),
    );
    expect(response.status).toBe(403);
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it("forwards section uploads with their original multipart body", async () => {
    const body = new FormData();
    body.set("kind", "book");
    body.set(
      "file",
      new Blob(["fixture"], { type: "application/pdf" }),
      "fixture.pdf",
    );
    const response = await item.POST(
      request("publications/assets", {
        method: "POST",
        headers: { Origin: origin },
        body,
      }),
      itemContext("publications", "assets"),
    );
    expect(response.status).toBe(201);
    const [backendPath, options] = mocks.request.mock.calls[0]!;
    expect(backendPath).toBe("/admin/content-pages/publications/assets");
    expect(options.body).toBeInstanceOf(FormData);
    expect(options.body.get("kind")).toBe("book");
  });
});
