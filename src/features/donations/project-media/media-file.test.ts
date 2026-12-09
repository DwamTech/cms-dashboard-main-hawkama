import { describe, expect, it, vi } from "vitest";
import { projectMediaFile } from "./media-file.core";
import { mediaPreviewUrl } from "./media.contracts";

const baseUrl = "https://backend.test/api";
const request = new Request(
  "https://dashboard.test/api/donations/projects/1/media/2/file",
  { headers: { Range: "bytes=0-7" } },
);
const png = { type: "image", mime_type: "image/png" };

describe("Scoped project media file BFF", () => {
  it("does not time out an active video body after receiving its headers", async () => {
    vi.useFakeTimers();
    try {
      const fetch = vi
        .fn()
        .mockResolvedValue(
          new Response("webm", { headers: { "Content-Type": "video/webm" } }),
        );
      const response = await projectMediaFile(request, "1", "2", {
        baseUrl,
        token: "session",
        fetch,
      });
      await vi.advanceTimersByTimeAsync(20_000);
      expect(fetch.mock.calls[0]?.[1].signal.aborted).toBe(false);
      expect(await response.text()).toBe("webm");
    } finally {
      vi.useRealTimers();
    }
  });
  it("streams approved bytes with a server-only session and fixed identifiers", async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(new Uint8Array([137, 80, 78, 71]), {
        status: 206,
        headers: {
          "Content-Type": "image/png",
          "Content-Range": "bytes 0-3/4",
        },
      }),
    );
    const response = await projectMediaFile(request, "1", "2", {
      baseUrl,
      token: "server-session",
      fetch,
    });
    expect(String(fetch.mock.calls[0]?.[0])).toBe(
      "https://backend.test/api/admin/donation-projects/1/media/2/file",
    );
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      redirect: "error",
      cache: "no-store",
    });
    const headers = new Headers(fetch.mock.calls[0]?.[1].headers);
    expect(headers.get("authorization")).toBe("Bearer server-session");
    expect(headers.get("range")).toBe("bytes=0-7");
    expect(response.status).toBe(206);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.has("authorization")).toBe(false);
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([
      137, 80, 78, 71,
    ]);
  });
  it.each([401, 403, 404, 416])(
    "preserves authoritative denial %i without disclosing upstream bodies",
    async (status) => {
      const fetch = vi
        .fn()
        .mockResolvedValue(new Response("sensitive diagnostic", { status }));
      const response = await projectMediaFile(request, "1", "2", {
        baseUrl,
        token: "session",
        fetch,
      });
      expect(response.status).toBe(status);
      expect(await response.text()).toBe("");
    },
  );
  it.each(["text/html", "image/svg+xml", "application/octet-stream"])(
    "rejects unexpected content type %s",
    async (mime) => {
      const fetch = vi
        .fn()
        .mockResolvedValue(
          new Response("untrusted", { headers: { "Content-Type": mime } }),
        );
      expect(
        (
          await projectMediaFile(request, "1", "2", {
            baseUrl,
            token: "session",
            fetch,
          })
        ).status,
      ).toBe(502);
    },
  );
  it.each([
    "../2",
    "0",
    "2?url=https://evil.test",
    "https://evil.test/a",
    "2%2fsecret",
  ])("rejects malformed locator %s before fetching", async (id) => {
    const fetch = vi.fn();
    expect(
      (
        await projectMediaFile(request, "1", id, {
          baseUrl,
          token: "session",
          fetch,
        })
      ).status,
    ).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("does not fetch without a session", async () => {
    const fetch = vi.fn();
    expect(
      (
        await projectMediaFile(request, "1", "2", {
          baseUrl,
          token: undefined,
          fetch,
        })
      ).status,
    ).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("keeps video ranges and fails closed on network/redirect errors", async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response("webm", {
        status: 206,
        headers: {
          "Content-Type": "video/webm",
          "Content-Range": "bytes 0-3/4",
        },
      }),
    );
    const response = await projectMediaFile(request, "1", "2", {
      baseUrl,
      token: "session",
      fetch,
    });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe("bytes 0-3/4");
    fetch.mockRejectedValueOnce(new TypeError("redirect rejected"));
    expect(
      (
        await projectMediaFile(request, "1", "2", {
          baseUrl,
          token: "session",
          fetch,
        })
      ).status,
    ).toBe(502);
  });
});

describe("Scoped media preview URL contract", () => {
  it("maps only the configured backend Admin endpoint to the authenticated BFF", () => {
    expect(
      mediaPreviewUrl(
        { ...png, url: `${baseUrl}/admin/donation-projects/1/media/2/file` },
        baseUrl,
      ),
    ).toBe("/api/donations/projects/1/media/2/file");
    expect(
      mediaPreviewUrl({ ...png, url: "/api/gallery-media/1/file" }, baseUrl),
    ).toBe("/api/gallery-media/1/file");
    expect(
      mediaPreviewUrl(
        {
          ...png,
          url: "https://backend.test/api/public/donation-project-media/2/file",
        },
        baseUrl,
      ),
    ).toBe("https://backend.test/api/public/donation-project-media/2/file");
  });
  it.each([
    "https://evil.test/api/admin/donation-projects/1/media/2/file",
    "https://user:password@backend.test/api/admin/donation-projects/1/media/2/file",
    "javascript:alert(1)",
    "//evil.test/api/gallery-media/1/file",
    "/api/gallery-media/1/file/extra",
    "/api/private/1/file",
    "https://backend.test/api/admin/donation-projects/1/media/2%2fsecret/file",
    "https://backend.test/api/admin/donation-projects/1/media/2/file?token=secret",
  ])("rejects untrusted scoped URL %s", (url) => {
    expect(mediaPreviewUrl({ ...png, url }, baseUrl)).toBeNull();
  });
  it("still rejects unsupported MIME", () => {
    expect(
      mediaPreviewUrl(
        {
          ...png,
          mime_type: "image/svg+xml",
          url: "/api/gallery-media/1/file",
        },
        baseUrl,
      ),
    ).toBeNull();
  });
});
