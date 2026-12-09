import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  context: vi.fn(),
  enabled: true,
  tourist: false,
  deployment: undefined as string | undefined,
}));
vi.mock("./dynamic.server", () => ({
  governancePagesAvailable: async () => mocks.enabled,
  sectionPagesAvailable: async (section: string) =>
    ["programs", "publications"].includes(section) && mocks.tourist && mocks.deployment !== "binqasim",
}));
vi.mock("@/core/api/server-api-client", () => ({
  serverApiClient: { request: mocks.request },
}));
vi.mock("@/server/auth-bff/route-context", () => ({
  createAuthBffRequestContext: mocks.context,
}));
import { governanceRequest } from "./bff";

describe("governance BFF", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.enabled = true;
    mocks.tourist = false;
    mocks.deployment = undefined;
    mocks.context.mockReturnValue({ token: "test-session" });
    mocks.request.mockResolvedValue({ success: true, data: { data: [] } });
  });
  it("returns 404 without calling the backend when the deployment flag is disabled", async () => {
    mocks.enabled = false;
    expect(
      (
        await governanceRequest(
          new Request("http://localhost/api/governance-pages"),
        )
      ).status,
    ).toBe(404);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("isolates section endpoints and forwards allowed sections", async () => {
    const req = () => new Request("http://localhost/api/content-pages/programs");
    expect((await governanceRequest(req(), undefined, "programs")).status).toBe(404);
    mocks.tourist = true;
    mocks.deployment = "binqasim";
    expect((await governanceRequest(req(), undefined, "programs")).status).toBe(404);
    mocks.deployment = undefined;
    expect((await governanceRequest(req(), undefined, "unknown")).status).toBe(404);
    expect((await governanceRequest(req(), undefined, "programs")).status).toBe(200);
    expect(mocks.request).toHaveBeenCalledWith("/admin/content-pages/programs", expect.objectContaining({ method: "GET" }));
  });
  it("requires a session before contacting Laravel", async () => {
    mocks.context.mockReturnValue({});
    expect(
      (
        await governanceRequest(
          new Request("http://localhost/api/governance-pages"),
        )
      ).status,
    ).toBe(401);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("rejects cross-origin writes", async () => {
    const request = new Request("http://localhost/api/governance-pages", {
      method: "POST",
      headers: { origin: "https://other.example" },
      body: "{}",
    });
    expect((await governanceRequest(request)).status).toBe(403);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("forwards authenticated page updates without exposing the session to the browser", async () => {
    const body = { title: "السياسات", is_published: false, blocks: [] };
    const response = await governanceRequest(
      new Request("http://localhost/api/governance-pages/2", {
        method: "PATCH",
        headers: {
          origin: "http://localhost",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      }),
      "2",
    );
    expect(response.status).toBe(200);
    expect(mocks.request).toHaveBeenCalledWith(
      "/admin/governance-pages/2",
      expect.objectContaining({
        method: "PATCH",
        authorization: "Bearer test-session",
        body,
      }),
    );
    expect(await response.text()).not.toContain("test-session");
  });
  it.each([
    ["omitted", undefined],
    ["null", null],
    ["empty", ""],
    ["provided", "A description"],
  ])("accepts a created page with %s description without retrying", async (_label, description) => {
    const page = { id: 7, title: "Policies", slug: "policies", blocks: [], is_published: false, sort_order: 0,
      ...(description === undefined ? {} : { description }) };
    mocks.request.mockImplementation(async (_url, options) => {
      const parsed = options.responseSchema.safeParse({ data: page });
      return parsed.success ? { success: true, data: parsed.data } : { success: false, error: { status: 503 } };
    });
    const response = await governanceRequest(new Request("http://localhost/api/governance-pages", {
      method: "POST", headers: { origin: "http://localhost", "content-type": "application/json" },
      body: JSON.stringify({ title: "Policies", slug: "policies", blocks: [], is_published: false,
        ...(description === undefined ? {} : { description }) }),
    }));
    expect(response.status).toBe(201);
    const result = await response.json();
    expect(result.data.data).toMatchObject({ id: 7, slug: "policies" });
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
  it("accepts an update response with an omitted description and still rejects invalid pages", async () => {
    mocks.request.mockImplementation(async (_url, options) => {
      const parsed = options.responseSchema.safeParse({ data: { id: 7, title: "Updated", slug: "policies", blocks: [], is_published: false, sort_order: 0 } });
      expect(options.responseSchema.safeParse({ data: { id: "invalid" } }).success).toBe(false);
      return parsed.success ? { success: true, data: parsed.data } : { success: false, error: { status: 503 } };
    });
    const response = await governanceRequest(new Request("http://localhost/api/governance-pages/7", {
      method: "PATCH", headers: { origin: "http://localhost", "content-type": "application/json" }, body: JSON.stringify({ title: "Updated" }),
    }), "7");
    expect(response.status).toBe(200);
    expect((await response.json()).data.data).toMatchObject({ id: 7, slug: "policies" });
    expect(mocks.request).toHaveBeenCalledTimes(1);
  });
  it("preserves backend validation failures", async () => {
    mocks.request.mockResolvedValue({
      success: false,
      error: { status: 422, fieldErrors: { slug: ["مكرر"] } },
    });
    const response = await governanceRequest(
      new Request("http://localhost/api/governance-pages", {
        method: "POST",
        headers: { origin: "http://localhost" },
        body: "{}",
      }),
    );
    expect(response.status).toBe(422);
    expect((await response.json()).error.fieldErrors.slug).toEqual(["مكرر"]);
  });
  it("rejects malformed identifiers before contacting Laravel", async () => {
    expect(
      (
        await governanceRequest(
          new Request("http://localhost/api/governance-pages/no"),
          "no",
        )
      ).status,
    ).toBe(404);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("accepts bounded multipart video chunks and validates pending acknowledgements", async () => {
    mocks.request.mockResolvedValue({ success: true, data: { data: { pending: true, received: 1, total: 2 } } });
    const body = new FormData();
    body.set("kind", "video");
    body.set("chunk", new Blob(["chunk"]), "chunk.bin");
    const response = await governanceRequest(new Request("http://localhost/api/governance-pages/assets", {
      method: "POST", headers: { origin: "http://localhost" }, body,
    }), "assets");
    expect(response.status).toBe(201);
    const options = mocks.request.mock.calls[0]![1];
    expect(options.responseSchema.safeParse({ data: { pending: true, received: 1, total: 2 } }).success).toBe(true);
    expect(options.body).toBeInstanceOf(FormData);
  });
  it("rejects an oversized asset body before forwarding it", async () => {
    const response = await governanceRequest(new Request("http://localhost/api/governance-pages/assets", {
      method: "POST",
      headers: { origin: "http://localhost", "content-type": "application/octet-stream" },
      body: new Uint8Array(67 * 1024 * 1024),
    }), "assets");
    expect(response.status).toBe(413);
    expect(mocks.request).not.toHaveBeenCalled();
  });
});
