import { describe, expect, it, vi } from "vitest";
import { proxySupportRequestFile } from "./support-request-file-proxy";

describe("support attachment download", () => {
  it("requires a session before requesting institutional documents", async () => {
    const fetcher = vi.fn();
    const result = await proxySupportRequestFile("1", "license_certificate_path", new Request("http://localhost"), undefined, { backendApiUrl: "http://localhost:8000/api", fetch: fetcher }, "institutional");
    expect(result.status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("only proxies allowed institutional files with server-side authorization", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("pdf", { headers: { "content-type": "application/pdf" } }));
    const deps = { backendApiUrl: "http://localhost:8000/api", fetch: fetcher };
    const result = await proxySupportRequestFile("1", "license_certificate_path", new Request("http://localhost"), "session-token", deps, "institutional");
    expect(result.status).toBe(200);
    expect(result.headers.get("cache-control")).toContain("private");
    expect(String(fetcher.mock.calls[0]?.[0])).toContain("/admin/support/institutional/requests/1/files/license_certificate_path");
    const invalid = await proxySupportRequestFile("1", "bank_account_iban", new Request("http://localhost"), "session-token", deps, "institutional");
    expect(invalid.status).toBe(404);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
