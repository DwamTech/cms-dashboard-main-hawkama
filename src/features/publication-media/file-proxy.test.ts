import { describe, expect, it, vi } from "vitest";
import { proxyPublicationMedia } from "./file-proxy";
import { mediaPreviewUrl } from "./preview-url";
const id = "12345678-1234-4234-8234-123456789abc";
const backend = "https://backend.example.test/api";
const request = (headers?: HeadersInit, method = "GET") => new Request("https://admin.example.test/api/publication-media/" + id, { ...(headers === undefined ? {} : { headers }), method });

describe("private publication media BFF", () => {
  it("refuses guests and bad asset identifiers without fetching", async () => {
    const fetcher = vi.fn();
    expect((await proxyPublicationMedia(request(), id, undefined, backend, fetcher)).status).toBe(401);
    expect((await proxyPublicationMedia(request(), "../private", "synthetic", backend, fetcher)).status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("streams authenticated range previews without cookies or upstream public caching", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("test", { status: 206, headers: { "content-type": "video/mp4", "content-range": "bytes 0-3/100", "content-length": "4", "cache-control": "public, max-age=31536000", "set-cookie": "must-not-forward", "x-accel-redirect": "/private/path" } }));
    const result = await proxyPublicationMedia(request({ range: "bytes=0-3", cookie: "private=test" }), id, "synthetic-test-token", backend, fetcher);
    expect(result.status).toBe(206);
    expect(await result.text()).toBe("test");
    expect(result.headers.get("content-range")).toBe("bytes 0-3/100");
    expect(result.headers.get("cache-control")).toBe("private, no-store");
    expect(result.headers.get("set-cookie")).toBeNull();
    expect(result.headers.get("x-accel-redirect")).toBeNull();
    const [url, options] = fetcher.mock.calls[0]!;
    expect(String(url)).toBe(backend + "/admin/publication-media/" + id);
    expect(options.headers.get("authorization")).toBe("Bearer synthetic-test-token");
    expect(options.headers.get("range")).toBe("bytes=0-3");
    expect(options.headers.get("cookie")).toBeNull();
    expect(options.cache).toBe("no-store");
    expect(options.redirect).toBe("manual");
  });
  it.each([401, 403, 404, 416])("preserves Backend denial %s without forwarding its body", async (status) => {
    const fetcher = vi.fn().mockResolvedValue(new Response("private error details", { status }));
    const result = await proxyPublicationMedia(request(), id, "synthetic", backend, fetcher);
    expect(result.status).toBe(status);
    expect(await result.text()).toBe("");
    expect(result.headers.get("cache-control")).toBe("private, no-store");
  });
  it("refuses invalid multi-range requests before fetching", async () => {
    const fetcher = vi.fn();
    expect((await proxyPublicationMedia(request({ range: "bytes=0-1,3-4" }), id, "synthetic", backend, fetcher)).status).toBe(416);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it.each([302, 500])("does not follow redirects or disclose upstream failure %s", async (status) => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status, headers: { location: "https://other.example.test/private" } }));
    expect((await proxyPublicationMedia(request(), id, "synthetic", backend, fetcher)).status).toBe(502);
  });
  it("supports HEAD and attachment disposition without returning file bytes", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { headers: { "content-type": "application/pdf", "content-length": "100", "content-disposition": 'inline; filename="file.pdf"' } }));
    const response = await proxyPublicationMedia(request(undefined, "HEAD"), id, "synthetic", backend, fetcher);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
    expect(fetcher.mock.calls[0]![1].method).toBe("HEAD");
    expect(response.headers.get("content-disposition")).toBe('inline; filename="file.pdf"');
  });
  it("rejects unexpected HTML or JSON instead of rendering it as a preview", async () => {
    for (const mime of ["text/html", "application/json"]) {
      const fetcher = vi.fn().mockResolvedValue(new Response("unsafe", { headers: { "content-type": mime } }));
      expect((await proxyPublicationMedia(request(), id, "synthetic", backend, fetcher)).status).toBe(502);
    }
  });
});

describe("render-only canonical media mapping", () => {
  it("uses a same-origin authenticated preview without changing the persisted URL", () => {
    const original = backend + "/publication-media/" + id;
    expect(mediaPreviewUrl(original)).toBe("/api/publication-media/" + id);
    expect(original).toBe(backend + "/publication-media/" + id);
  });
  it.each(["https://backend.example.test/storage/governance/old.mp4", "https://example.test/old.pdf", "blob:synthetic", "/legacy-image.jpg", "https://example.test/api/publication-media/not-a-uuid"]) ("preserves legacy and external URL %s", (url) => expect(mediaPreviewUrl(url)).toBe(url));
  it("maps the canonical file suffix without persisting the BFF URL", () => {
    expect(mediaPreviewUrl(backend + "/publication-media/" + id + "/file.mp4")).toBe("/api/publication-media/" + id);
  });
  it("preserves optional values", () => { expect(mediaPreviewUrl(null)).toBeNull(); expect(mediaPreviewUrl(undefined)).toBeUndefined(); });
});
