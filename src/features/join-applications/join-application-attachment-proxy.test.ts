import { describe, expect, it, vi } from "vitest";

import { proxyApplicationAttachment } from "./join-application-attachment-proxy";

const request = () => new Request("https://dashboard.test/api/join-applications/guides/1/attachments/2");

describe("proxyApplicationAttachment", () => {
  it.each(["members", "volunteers", "guides", "jobs"])("protects attachments for %s", async (type) => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response("doc", { headers: { "content-type": "application/msword" } }));
    const response = await proxyApplicationAttachment("1", "2", request(), "token", { backendApiUrl: "https://backend.test/api", fetch }, type);
    expect(response.status).toBe(200);
    expect(String(fetch.mock.calls[0]![0])).toContain(`/api/admin/join-applications/${type}/1/attachments/2`);
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("requires an authenticated session and numeric application and attachment identifiers", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    expect((await proxyApplicationAttachment("1", "2", request(), undefined, { backendApiUrl: "https://backend.test/api", fetch })).status).toBe(401);
    expect((await proxyApplicationAttachment("../1", "2", request(), "token", { backendApiUrl: "https://backend.test/api", fetch })).status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("streams an allowed protected attachment with server-side authorization only", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response("%PDF-test", { status: 200, headers: { "content-type": "application/pdf", "content-disposition": 'attachment; filename="identity.pdf"' } }));
    const response = await proxyApplicationAttachment("1", "2", request(), "private-token", { backendApiUrl: "https://backend.test/api", fetch });

    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toContain("identity.pdf");
    expect(response.headers.get("cache-control")).toContain("no-store");
    const [url, options] = fetch.mock.calls[0]!;
    expect(String(url)).toContain("/api/admin/join-applications/guides/1/attachments/2");
    expect(new Headers(options?.headers).get("authorization")).toBe("Bearer private-token");
  });

  it("denies a missing attachment without exposing an upstream response", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response("private trace", { status: 404 }));
    const response = await proxyApplicationAttachment("1", "2", request(), "token", { backendApiUrl: "https://backend.test/api", fetch });
    expect(response.status).toBe(404);
    expect(await response.text()).not.toContain("private trace");
  });
});
