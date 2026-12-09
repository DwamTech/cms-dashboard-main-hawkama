import { describe, expect, it, vi } from "vitest";
import { proxyAdminCreation } from "./admin-create-proxy";
import {
  creationFormSchema,
  fieldRequired,
  fieldVisible,
  creationUploadLimitError,
  type CreationField,
  type CreationForm,
} from "./admin-create-contracts";
const origin = "https://dashboard.example.test";
const base = "https://backend.example.test/api";
const saved = {
  id: 8,
  kind: "individual",
  request_number: "0000000123",
  status: "pending",
  mail_state: "pending",
};
const make = (method = "POST", foreign = false) =>
  new Request(
    `${origin}/api/support-request-creation/individual`,
    method === "POST"
      ? {
          method,
          headers: { origin: foreign ? "https://evil.example.test" : origin },
          body: new FormData(),
        }
      : undefined,
  );
const field = (extra: Partial<CreationField> = {}): CreationField => ({
  name: "email",
  label: "البريد",
  type: "email",
  section: "contact",
  required: false,
  integer: false,
  min: null,
  max: 255,
  accept: null,
  pdf_max_kb: null,
  conditional: null,
  options: null,
  ...extra,
});
const form = (fields: CreationField[]): CreationForm => ({
  kind: "individual",
  profile: "generic",
  fields,
  sections: { contact: "التواصل" },
  statuses: { pending: "قيد الانتظار" },
});

describe("administrative intake security boundary", () => {
  it("rejects guests, cross-origin writes, invalid kinds and paths without upstream calls", async () => {
    const fetch = vi.fn();
    const deps = { backendApiUrl: base, fetch };
    expect(
      (await proxyAdminCreation(make(), "individual", "", undefined, deps))
        .status,
    ).toBe(401);
    expect(
      (
        await proxyAdminCreation(
          make("POST", true),
          "individual",
          "",
          "local",
          deps,
        )
      ).status,
    ).toBe(403);
    expect(
      (await proxyAdminCreation(make(), "../other", "", "local", deps)).status,
    ).toBe(404);
    expect(
      (
        await proxyAdminCreation(
          make("GET"),
          "individual",
          "../../private",
          "local",
          deps,
        )
      ).status,
    ).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("streams multipart once with only the server token, drops response extras and never redirects/retries", async () => {
    const fetch = vi.fn(
      async (_input: RequestInfo | URL, init: RequestInit = {}) => {
        expect(init.redirect).toBe("manual");
        expect(new Headers(init.headers).get("authorization")).toBe(
          "Bearer local",
        );
        expect(init.body).toBeInstanceOf(ReadableStream);
        await new Response(init.body).arrayBuffer();
        return Response.json(
          {
            ...saved,
            private_path: "/private",
            email: "not-for-output@example.test",
          },
          { status: 201 },
        );
      },
    );
    const response = await proxyAdminCreation(
      make(),
      "individual",
      "",
      "local",
      { backendApiUrl: base, fetch },
    );
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toEqual({ success: true, data: saved });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it.each([401, 403, 409, 413, 429, 503])(
    "preserves safe status %i without exposing upstream content",
    async (status) => {
      const fetch = vi
        .fn()
        .mockResolvedValue(
          Response.json({ password: "must-never-leave" }, { status }),
        );
      const response = await proxyAdminCreation(
        make(),
        "individual",
        "",
        "local",
        { backendApiUrl: base, fetch },
      );
      expect(response.status).toBe(status);
      expect(await response.text()).not.toContain("must-never-leave");
    },
  );
  it("rejects unknown length declarations and does not buffer large payloads", async () => {
    const fetch = vi.fn();
    const request = make();
    request.headers.set("content-length", String(200 * 1024 * 1024));
    expect(
      (
        await proxyAdminCreation(request, "individual", "", "local", {
          backendApiUrl: base,
          fetch,
        })
      ).status,
    ).toBe(413);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("keeps validation errors without exposing unrelated response metadata", async () => {
    const fetch = vi.fn().mockResolvedValue(
      Response.json(
        {
          errors: { email: ["أدخل بريداً صحيحاً"], "../private": ["no"] },
          debug: "internal",
        },
        { status: 422 },
      ),
    );
    const response = await proxyAdminCreation(
      make(),
      "individual",
      "",
      "local",
      { backendApiUrl: base, fetch },
    );
    expect(await response.json()).toEqual({
      success: false,
      errors: { email: ["أدخل بريداً صحيحاً"] },
    });
  });
  it("fails closed on network loss and mismatched contracts", async () => {
    const fetch = vi
      .fn()
      .mockRejectedValue(new Error("private network address"));
    const response = await proxyAdminCreation(
      make(),
      "individual",
      "",
      "local",
      { backendApiUrl: base, fetch },
    );
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("private network address");
    expect(fetch).toHaveBeenCalledTimes(1);
    fetch.mockResolvedValueOnce(
      Response.json({ ...saved, kind: "institutional" }),
    );
    expect(
      (
        await proxyAdminCreation(make(), "individual", "", "local", {
          backendApiUrl: base,
          fetch,
        })
      ).status,
    ).toBe(502);
  });
});

describe("admin creation step transport", () => {
  it("guards the validation POST and forwards only the allowed step route", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () =>
      Response.json({
        kind: "individual",
        step: "identity",
        valid: true,
        ignored: "not returned",
      }),
    );
    const deps = { backendApiUrl: base, fetch };
    expect(
      (
        await proxyAdminCreation(
          make("POST", true),
          "individual",
          "validate-step",
          "auth",
          deps,
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await proxyAdminCreation(
          make(),
          "individual",
          "validate-step",
          undefined,
          deps,
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await proxyAdminCreation(
          make("GET"),
          "individual",
          "validate-step",
          "auth",
          deps,
        )
      ).status,
    ).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
    const response = await proxyAdminCreation(
      make(),
      "individual",
      "validate-step",
      "auth",
      deps,
    );
    expect(await response.json()).toEqual({
      success: true,
      data: { kind: "individual", step: "identity", valid: true },
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(String(fetch.mock.calls[0]?.[0])).toMatch(
      /\/admin\/support-request-creation\/individual\/validate-step$/,
    );
  });
});

describe("profile-specific form behavior", () => {
  it("accepts the deployment phone hint and schemas from older backends", () => {
    const schema = form([field({ name: "phone_number", type: "tel" })]);
    const phoneHint = "أدخل الرقم المحلي أو الرقم الدولي مع رمز الدولة +966";
    expect(
      creationFormSchema.parse({ ...schema, phone_hint: phoneHint }).phone_hint,
    ).toBe(phoneHint);
    expect(creationFormSchema.parse(schema).phone_hint).toBeUndefined();
  });
  it("keeps email, education and CV optional", () => {
    const schema = form([
      field(),
      field({ name: "cv_path", type: "file" }),
      field({ name: "academic_qualification_path", type: "file" }),
    ]);
    for (const input of schema.fields)
      expect(fieldRequired(input, {})).toBe(false);
  });
  it("conditional fields follow the selected value", () => {
    const input = field({
      name: "income_source",
      conditional: { field: "has_income", values: ["true", "1"] },
    });
    expect(fieldVisible(input, { has_income: "0" })).toBe(false);
    expect(fieldRequired(input, { has_income: "0" })).toBe(false);
    expect(fieldVisible(input, { has_income: "1" })).toBe(true);
    expect(fieldRequired(input, { has_income: "1" })).toBe(true);
  });
  it("preserves the Dashboard aggregate upload cap", () => {
    const upload = new File(["synthetic"], "cv.pdf");
    expect(creationUploadLimitError({ cv_path: upload })).toBeUndefined();
    Object.defineProperty(upload, "size", { value: 101 * 1024 * 1024 });
    expect(creationUploadLimitError({ cv_path: upload })).toContain("100 MB");
  });
  it("rejects invalid metadata and unsupported public profiles", () => {
    expect(
      creationFormSchema.safeParse({ ...form([field()]), profile: "spoofed" })
        .success,
    ).toBe(false);
  });
});
