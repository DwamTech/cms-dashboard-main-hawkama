import { describe, expect, it, vi } from "vitest";

import { apiFailure, apiSuccess } from "../../core/api/api-response";
import type { ServerApiClient } from "../../core/api/server-api-client.core";

import {
  deleteIdentityImage,
  getIdentity,
  updateIdentity,
  uploadIdentityImage,
} from "./settings-bff.core";
import { normalizeSettingsTab } from "./settings.contracts";

const identity = {
  name_ar: "مؤسسة تجريبية",
  name_en: "Synthetic Org",
  description_ar: null,
  description_en: null,
  primary_color: "#7A1F5C",
  secondary_color: null,
  logo_url: "https://cms.test/storage/site-identity/logo/a.webp",
  logo_dark_url: null,
  favicon_url: null,
  source: "cms",
};

function mockClient(result: unknown = apiSuccess({ data: identity })) {
  const call = vi.fn().mockResolvedValue(result);
  return { call, client: { request: call } as unknown as ServerApiClient };
}

function jsonRequest(body: unknown): Request {
  return new Request("https://cms.test/api/settings/identity", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function fileRequest(file: File): Request {
  const body = new FormData();
  body.set("file", file);
  return new Request("https://cms.test/api/settings/identity/logo", { method: "POST", body });
}

describe("site identity BFF", () => {
  it("requires a session and forwards the token server-side", async () => {
    const { client, call } = mockClient();
    expect((await getIdentity(client)).status).toBe(401);
    expect(call).not.toHaveBeenCalled();

    const result = await getIdentity(client, "synthetic-token");
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ success: true, data: { name_en: "Synthetic Org" } });
    expect(call).toHaveBeenCalledWith("/admin/site-identity", expect.objectContaining({ authorization: "Bearer synthetic-token" }));
  });

  it("forwards only allowlisted, well-formed fields", async () => {
    const { client, call } = mockClient();
    expect((await updateIdentity(jsonRequest({ name_en: "x", site_name: "y" }), client, "t")).status).toBe(422);
    expect((await updateIdentity(jsonRequest({ primary_color: "red" }), client, "t")).status).toBe(422);
    expect((await updateIdentity(jsonRequest({ name_ar: "<b>x</b>" }), client, "t")).status).toBe(422);
    expect(call).not.toHaveBeenCalled();

    expect((await updateIdentity(jsonRequest({ name_en: "Synthetic Org", description_en: null }), client, "t")).status).toBe(200);
    expect(call).toHaveBeenCalledWith("/admin/site-identity", expect.objectContaining({ method: "PUT", body: { name_en: "Synthetic Org", description_en: null } }));
  });

  it("uploads only known slots and supported images, and passes Laravel errors through", async () => {
    const png = new File([new Uint8Array([137, 80, 78, 71])], "logo.png", { type: "image/png" });
    const svg = new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" });
    const { client, call } = mockClient();

    expect((await uploadIdentityImage(fileRequest(png), "banner", client, "t")).status).toBe(404);
    expect((await uploadIdentityImage(fileRequest(svg), "logo", client, "t")).status).toBe(422);
    expect(call).not.toHaveBeenCalled();

    expect((await uploadIdentityImage(fileRequest(png), "logo", client, "t")).status).toBe(201);
    const [endpoint, options] = call.mock.calls[0] as [string, { method: string; body: FormData }];
    expect(endpoint).toBe("/admin/site-identity/logo");
    expect(options.body.get("file")).toBeInstanceOf(File);

    const rejected = mockClient(apiFailure("VALIDATION_FAILED", { status: 422 }));
    expect((await uploadIdentityImage(fileRequest(png), "favicon", rejected.client, "t")).status).toBe(422);
    expect((await deleteIdentityImage("logo_dark", client, "t")).status).toBe(200);
    expect((await deleteIdentityImage("other", client, "t")).status).toBe(404);
  });

  it("offers the identity tab to every settings manager", () => {
    expect(normalizeSettingsTab("identity", false, false)).toBe("identity");
    expect(normalizeSettingsTab("unknown", false, false)).toBe("contact");
  });
});
