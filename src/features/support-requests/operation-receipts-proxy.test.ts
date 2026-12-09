import { describe, expect, it, vi } from "vitest";
import { proxyOperationReceipt } from "./operation-receipts-proxy";

const base = "https://backend.example.test/api";
const info = {
  receipt: {
    id: 1,
    label: "إيصال العملية",
    mail_state: "pending",
    created_at: "2026-11-17T00:00:00Z",
    sent_at: null,
  },
};
function upload() {
  const body = new FormData();
  body.set(
    "receipt",
    new File(["%PDF"], "receipt.pdf", { type: "application/pdf" }),
  );
  body.set("recipient_email", "beneficiary@example.test");
  body.set("status", "completed");
  body.set("path", "../../private");
  return new Request(
    "https://dashboard.example.test/api/support-operation-receipts/individual/1",
    { method: "POST", body },
  );
}

describe("private operation receipt BFF", () => {
  it("refuses anonymous and invalid resources without reaching Backend", async () => {
    const fetch = vi.fn();
    const request = new Request("https://dashboard.example.test/api");
    expect(
      (
        await proxyOperationReceipt(request, "individual", "1", undefined, {
          backendApiUrl: base,
          fetch,
        })
      ).status,
    ).toBe(401);
    for (const [kind, id] of [
      ["other", "1"],
      ["individual", "../1"],
      ["institutional", "0"],
    ])
      expect(
        (
          await proxyOperationReceipt(request, kind!, id!, "session", {
            backendApiUrl: base,
            fetch,
          })
        ).status,
      ).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each(["individual", "institutional"])(
    "forwards bounded multipart with server auth for %s",
    async (kind) => {
      const fetch = vi.fn(async (_url: unknown, init?: RequestInit) => {
        expect(String(_url)).toBe(
          `${base}/admin/support-operation-receipts/${kind}/1`,
        );
        expect((init?.headers as Record<string, string>).authorization).toBe(
          "Bearer session",
        );
        expect(init?.cache).toBe("no-store");
        expect(init?.redirect).toBe("manual");
        const body = init?.body as FormData;
        expect(body.get("receipt")).toBeInstanceOf(File);
        expect(body.get("recipient_email")).toBe("beneficiary@example.test");
        expect(body.has("path")).toBe(false);
        expect(body.has("status")).toBe(false);
        return Response.json(info, { status: 201 });
      });
      const response = await proxyOperationReceipt(
        upload(),
        kind,
        "1",
        "session",
        { backendApiUrl: base, fetch },
      );
      expect(response.status).toBe(201);
      expect(response.headers.get("cache-control")).toContain("no-store");
      expect(await response.json()).toEqual({ success: true, data: info });
    },
  );
  it("limits unknown-length uploads before parsing or sending them", async () => {
    const fetch = vi.fn();
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(6 * 1024 * 1024 + 1));
        controller.close();
      },
    });
    const request = new Request("https://dashboard.example.test/api", {
      method: "POST",
      headers: { "content-type": "multipart/form-data; boundary=synthetic" },
      body,
      duplex: "half",
    } as RequestInit);
    expect(
      (
        await proxyOperationReceipt(request, "individual", "1", "session", {
          backendApiUrl: base,
          fetch,
        })
      ).status,
    ).toBe(413);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("strips private metadata from JSON", async () => {
    const fetch = vi.fn(async () =>
      Response.json({
        receipt: {
          ...info.receipt,
          path: "private/file.pdf",
          recipient: "private@example.test",
        },
      }),
    );
    const response = await proxyOperationReceipt(
      new Request("https://dashboard.example.test/api"),
      "individual",
      "1",
      "session",
      { backendApiUrl: base, fetch },
    );
    expect(await response.json()).toEqual({ success: true, data: info });
  });
  it("rejects redirects, malformed payloads and executable file content", async () => {
    for (const upstream of [
      new Response(null, {
        status: 302,
        headers: { location: "https://external.example" },
      }),
      Response.json({ path: "private" }),
    ]) {
      expect(
        (
          await proxyOperationReceipt(
            new Request("https://dashboard.example.test/api"),
            "individual",
            "1",
            "session",
            { backendApiUrl: base, fetch: vi.fn(async () => upstream) },
          )
        ).status,
      ).toBe(502);
    }
    const response = await proxyOperationReceipt(
      new Request("https://dashboard.example.test/api"),
      "individual",
      "1",
      "session",
      {
        backendApiUrl: base,
        fetch: vi.fn(
          async () =>
            new Response("html", { headers: { "content-type": "text/html" } }),
        ),
      },
      true,
    );
    expect(response.status).toBe(502);
  });
  it("downloads binary through the authenticated path without exposing storage paths", async () => {
    const response = await proxyOperationReceipt(
      new Request("https://dashboard.example.test/api"),
      "institutional",
      "1",
      "session",
      {
        backendApiUrl: base,
        fetch: vi.fn(
          async () =>
            new Response("%PDF", {
              headers: { "content-type": "application/pdf" },
            }),
        ),
      },
      true,
    );
    expect(await response.text()).toBe("%PDF");
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="operation-receipt.pdf"',
    );
    expect(response.headers.get("content-security-policy")).toContain(
      "sandbox",
    );
  });
});
