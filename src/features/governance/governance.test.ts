import { describe, expect, it, vi } from "vitest";
import { createServerApiClient } from "@/core/api/server-api-client.core";
import { getDashboardNavigation } from "@/shared/components/layout/dashboard-navigation";
import { canAccessDashboardRoute } from "@/core/authorization/dashboard-access";
import { validateServerEnvironment } from "@/core/env/server.schema";
import { governanceFlags, governanceTypes } from "./governance.contracts";
import { governanceBff } from "./governance-bff.core";
import { proxyGovernanceFile } from "./governance-file-proxy";

const admin = {
  id: "1",
  name: "Test",
  email: "test@example.test",
  role: "admin" as const,
  isActive: true as const,
  dashboardPermissions: [],
};
const document = {
  id: 1,
  title: "Test",
  description: null,
  governance_type: "regulations",
  is_published: false,
  published_at: "2026-01-01",
  report_year: null,
  sort_order: 0,
  file_type: "pdf",
  file_size: 42,
  file_url:
    "https://backend.test/api/admin/documents/1/file?governance_type=regulations",
  download_url: "https://backend.test/download",
};
const request = (
  method = "GET",
  body?: FormData,
  origin = "http://localhost",
) =>
  new Request(
    "http://localhost/api/governance-documents/regulations?page=2&per_page=12",
    {
      method,
      ...(body ? { body } : {}),
      headers: { origin },
    },
  );
function client(reply: unknown, status = 200) {
  const fetcher = vi.fn<typeof fetch>(async () =>
    Response.json(reply, { status }),
  );
  return {
    fetcher,
    api: createServerApiClient({
      baseUrl: () => "https://backend.test/api",
      normalizeApiBase: true,
      fetch: fetcher,
    }),
  };
}

describe("Binqasim governance server boundaries", () => {
  it("preserves shared defaults and only enables the Binqasim deployment", () => {
    expect(governanceFlags()).toEqual({ documents: false, legacy: true });
    expect(governanceFlags("other", true, false)).toEqual({
      documents: false,
      legacy: true,
    });
    expect(governanceFlags("binqasim", true, false)).toEqual({
      documents: true,
      legacy: false,
    });
    const env = validateServerEnvironment({});
    expect(env.BINQASIM_GOVERNANCE_DOCUMENTS_ENABLED).toBe(false);
    expect(env.BINQASIM_LEGACY_GOVERNANCE_ENABLED).toBe(true);
  });
  it("keeps legacy PDF management out of the primary Governance navigation", () => {
    const navigation = getDashboardNavigation(admin);
    expect(navigation.some((item) => item.id === "governance-documents")).toBe(
      false,
    );
    expect(
      canAccessDashboardRoute(
        { ...admin, role: "author", dashboardPermissions: ["books.manage"] },
        "/dashboard/governance-documents/regulations",
      ),
    ).toBe(false);
  });
  it("rejects disabled, unauthenticated, wrong category, traversal and cross-origin requests before fetching", async () => {
    const { api, fetcher } = client({});
    expect(
      (
        await governanceBff(
          request(),
          "regulations",
          undefined,
          "token",
          false,
          api,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await governanceBff(
          request(),
          "regulations",
          undefined,
          undefined,
          true,
          api,
        )
      ).status,
    ).toBe(401);
    expect(
      (await governanceBff(request(), "support", undefined, "token", true, api))
        .status,
    ).toBe(404);
    expect(
      (
        await governanceBff(
          request(),
          "regulations",
          "../1",
          "token",
          true,
          api,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await governanceBff(
          request("DELETE", undefined, "https://evil.test"),
          "regulations",
          "1",
          "token",
          true,
          api,
        )
      ).status,
    ).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it.each(governanceTypes)(
    "uses authenticated multipart create/update and exact category for %s",
    async (type) => {
      const { api, fetcher } = client({
        data: { ...document, governance_type: type },
      });
      const form = new FormData();
      form.set("title", "Test");
      form.set("_method", "DELETE");
      form.set("governance_type", "support");
      form.set("user_id", "99");
      form.set(
        "file_path",
        new Blob(["%PDF-1.4\n%%EOF"], { type: "application/pdf" }),
        "test.pdf",
      );
      expect(
        (
          await governanceBff(
            request("POST", form),
            type,
            undefined,
            "token",
            true,
            api,
          )
        ).status,
      ).toBe(201);
      const [url, options] = fetcher.mock.calls[0] as unknown as [
        URL,
        RequestInit,
      ];
      expect(String(url)).toContain("/api/admin/documents");
      expect(new Headers(options.headers).get("authorization")).toBe(
        "Bearer token",
      );
      const sent = options.body as FormData;
      expect(sent.get("governance_type")).toBe(type);
      expect(sent.has("user_id")).toBe(false);
      expect(sent.has("_method")).toBe(false);
      expect(
        (
          await governanceBff(
            request("PUT", form),
            type,
            "1",
            "token",
            true,
            api,
          )
        ).status,
      ).toBe(200);
      const updated = (
        fetcher.mock.calls[1] as unknown as [URL, RequestInit]
      )[1];
      expect(updated.method).toBe("POST");
      expect((updated.body as FormData).get("_method")).toBe("PUT");
    },
  );
  it("bounds multipart uploads even when Content-Length is absent", async () => {
    const { api, fetcher } = client({});
    // Raw request bytes model an untrusted incoming network stream without
    // invoking Undici's outgoing multipart generator on cancellation.
    const oversized = new Request(
      "http://localhost/api/governance-documents/regulations",
      {
        method: "POST",
        body: new Uint8Array(23 * 1024 * 1024),
        headers: {
          origin: "http://localhost",
          "content-type": "multipart/form-data; boundary=test",
        },
      },
    );
    const response = await governanceBff(
      oversized,
      "regulations",
      undefined,
      "token",
      true,
      api,
    );
    expect(response.status).toBe(413);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("preserves backend pagination and validation errors", async () => {
    const page = {
      data: [],
      total: 25,
      current_page: 2,
      last_page: 3,
      per_page: 12,
    };
    const { api, fetcher } = client(page);
    const response = await governanceBff(
      request(),
      "annual-reports",
      undefined,
      "token",
      true,
      api,
    );
    expect((await response.json()).data).toEqual(page);
    expect(String(fetcher.mock.calls[0]?.[0])).toContain(
      "governance_type=annual-reports",
    );
    expect(String(fetcher.mock.calls[0]?.[0])).toContain("page=2");
    const denied = client(
      { message: "Invalid file", errors: { file_path: ["Invalid PDF"] } },
      422,
    );
    expect(
      (
        await governanceBff(
          request("POST", new FormData()),
          "regulations",
          undefined,
          "token",
          true,
          denied.api,
        )
      ).status,
    ).toBe(422);
  });
  it("streams only authenticated PDFs from fixed document paths; does not forward redirects or HTML", async () => {
    const fetcher = vi.fn<typeof fetch>(
      async () =>
        new Response("%PDF-1.4", {
          headers: { "content-type": "application/pdf" },
        }),
    );
    const run = (
      token: string | undefined,
      id = "1",
      type = "regulations",
      enabled = true,
    ) =>
      proxyGovernanceFile(
        new Request("http://localhost/file?download=1&url=https://evil.test"),
        type,
        id,
        token,
        enabled,
        "https://backend.test/api",
        fetcher,
      );
    expect((await run(undefined)).status).toBe(401);
    expect((await run("token", "../support")).status).toBe(404);
    expect((await run("token", "1", "support")).status).toBe(404);
    expect((await run("token", "1", "regulations", false)).status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
    const response = await run("token");
    expect(await response.text()).toBe("%PDF-1.4");
    expect(response.headers.get("content-disposition")).toContain("attachment");
    expect(String(fetcher.mock.calls[0]?.[0])).toBe(
      "https://backend.test/api/admin/documents/1/file?governance_type=regulations&download=1",
    );
    const html = async () =>
      new Response("private", { headers: { "content-type": "text/html" } });
    expect(
      (
        await proxyGovernanceFile(
          request(),
          "regulations",
          "1",
          "token",
          true,
          "https://backend.test",
          html,
        )
      ).status,
    ).toBe(502);
    const draft = async () => new Response(null, { status: 404 });
    expect(
      (
        await proxyGovernanceFile(
          request(),
          "regulations",
          "1",
          "token",
          true,
          "https://backend.test",
          draft,
        )
      ).status,
    ).toBe(404);
  });
});
