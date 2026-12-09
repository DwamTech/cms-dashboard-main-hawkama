import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  formatSupportAmount, formatSupportRequestDate,
  institutionalSupportRequestDetailSchema, institutionalSupportRequestPageSchema,
  supportRequestDetailSchema, supportRequestPageSchema, supportRequestUpdateSchema,
} from "./support-requests.contracts";
import { proxySupportRequestFile } from "./support-request-file-proxy";
import { SupportRequestDetailView } from "./components/support-request-detail";
import { InstitutionalSupportRequestDetailView } from "./components/institutional-support-request-detail";

// Render the real loaded detail views with synthetic API data, without a DOM or network.
const state = vi.hoisted(() => ({ item: undefined as unknown, hook: 0 }));
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return { ...react, useState: (initial: unknown) => {
    const hook = state.hook++;
    if (hook === 0) return [state.item, vi.fn()];
    if (hook === 4) return [false, vi.fn()];
    return react.useState(initial);
  } };
});
vi.mock("./support-requests.client", () => ({
  getSupportRequest: vi.fn(), updateSupportRequest: vi.fn(),
  getInstitutionalSupportRequest: vi.fn(), updateInstitutionalSupportRequest: vi.fn(),
}));

const base = { id: 1, request_number: "BQWP-I-1000", phone_number: null, email: null,
  city: "مدينة اختبار", amount_requested: null, status: "archived", created_at: null,
  updated_at: null, is_legacy_import: true };
const individual = supportRequestDetailSchema.parse({ ...base, full_name: "اختبار",
  support_type: null, gender: "male", nationality: "اختبار", national_id: null,
  region: null, detailed_address: null, housing_type: null, housing_type_other: null,
  birth_date: null, identity_expiry_date: null, whatsapp_number: null,
  is_whatsapp_available: null, scientific_activity: null, scientific_activity_other: null,
  workplace: null, support_scope: null, support_type_other: null, has_income: null,
  income_source: null, income_sources: null, total_household_income: null,
  marital_status: null, family_members_count: null, bank_account_iban: null,
  bank_account_number: null, bank_name: null, additional_notes: null,
  rejection_reason: null, admin_response_message: null, available_files: [],
});
const institution = institutionalSupportRequestDetailSchema.parse({ ...base,
  institution_name: "مؤسسة اختبار", project_name: "مشروع اختبار", license_number: "test",
  ceo_name: null, ceo_mobile: null, whatsapp_number: null, activity_type: "charity",
  activity_type_other: null, project_type: "education", project_type_other: null,
  project_manager_name: null, project_manager_mobile: null, goal_1: null, goal_2: null,
  goal_3: null, goal_4: null, other_goals: null, beneficiaries: null,
  beneficiaries_other: null, project_cost: 123.45, project_outputs: null,
  support_scope: null, account_name: "اختبار", bank_account_iban: "test", bank_name: "اختبار",
  rejection_reason: null, admin_response_message: null, available_files: [],
});

describe("native historical support compatibility", () => {
  beforeEach(() => { state.hook = 0; });
  it("renders incomplete individuals with truthful missing fields", () => {
    state.item = individual;
    const html = renderToStaticMarkup(<SupportRequestDetailView id="1" />);
    expect(html).toContain("غير متوفر");
    expect(html).toContain("مؤرشف");
    expect(html).toContain("لا توجد مستندات مرفقة");
    expect(html).not.toContain("1970");
    expect(html).not.toContain("BHD");
  });
  it("renders incomplete institutions without defaulting NULL scope to partial", () => {
    state.item = institution;
    const html = renderToStaticMarkup(<InstitutionalSupportRequestDetailView id="1" />);
    expect(html).toContain("غير متوفر");
    expect(html).not.toContain("<dd>جزئي</dd>");
    expect(html).toContain("لا توجد مستندات مرفقة");
    expect(html).not.toContain("BHD");
  });
  it("renders only authorized BFF links for available institution attachments", () => {
    state.item = { ...institution, available_files: [{ field: "operational_plan_path", label: "الخطة التشغيلية" }] };
    const html = renderToStaticMarkup(<InstitutionalSupportRequestDetailView id="1" />);
    expect(html).toContain('/api/support-requests/institutional/1/files/operational_plan_path');
    expect(html).not.toContain('/storage/');
  });
  it("preserves null amounts and dates, real zero and known new-request currency", () => {
    expect(individual.amount_requested).toBeNull();
    expect(institution.amount_requested).toBeNull();
    expect(formatSupportRequestDate(null)).toBe("غير متوفر");
    expect(formatSupportAmount(null, true)).toBe("غير متوفر");
    expect(formatSupportAmount(0, true)).not.toBe("غير متوفر");
    expect(formatSupportAmount(10, true)).not.toBe(formatSupportAmount(10));
    expect(supportRequestUpdateSchema.parse({ status: "completed" })).toEqual({ status: "completed" });
    expect(supportRequestUpdateSchema.parse({ status: "archived" })).toEqual({ status: "archived" });
  });
  it("fails closed before network on anonymous or invalid institutional media requests", async () => {
    const fetcher = vi.fn();
    const req = new Request("https://dashboard.test/api/support-requests/1/files/email");
    const deps = { fetch: fetcher, backendApiUrl: "https://backend.test/api" };
    expect((await proxySupportRequestFile("1", "bank_certificate_path", req, undefined, deps, "institutional")).status).toBe(401);
    expect((await proxySupportRequestFile("1", "identity_image_path", req, "synthetic-token", deps, "institutional")).status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("forwards authorization without redirects or caching and keeps attachment headers", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("synthetic", { headers: {
      "content-type": "application/pdf", "content-disposition": 'attachment; filename="document.pdf"',
      "content-security-policy": "default-src 'none'; sandbox",
    } }));
    const response = await proxySupportRequestFile("1", "bank_certificate_path",
      new Request("https://dashboard.test/api/file"), "synthetic-token",
      { fetch: fetcher, backendApiUrl: "https://backend.test/api" }, "institutional");
    expect(String(fetcher.mock.calls[0]![0])).toBe("https://backend.test/api/admin/support/institutional/requests/1/files/bank_certificate_path");
    expect(fetcher.mock.calls[0]![1]).toMatchObject({ redirect: "manual", cache: "no-store", headers: { authorization: "Bearer synthetic-token" } });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("content-security-policy")).toBe("default-src 'none'; sandbox");
  });
  it.each([301, 302, 307, 308, 401, 403, 404, 500])("fails closed for upstream status %s without forwarding its body", async (status) => {
    const fetcher = vi.fn().mockResolvedValue(new Response("private upstream content", {
      status, headers: { location: "https://untrusted.test/private" },
    }));
    const response = await proxySupportRequestFile("1", "bank_certificate_path",
      new Request("https://dashboard.test/api/file"), "synthetic-token",
      { fetch: fetcher, backendApiUrl: "https://backend.test/api" }, "institutional");
    expect(response.status).toBe([401, 403, 404].includes(status) ? status : 502);
    expect(await response.text()).not.toContain("private upstream content");
    expect(response.headers.has("location")).toBe(false);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});

// Opt-in integration: validate real local rehearsal responses without exposing records on failure.
const responseFile = process.env.BINQASIM_REHEARSAL_API_RESPONSES;
describe.skipIf(!responseFile)("real disposable rehearsal API contracts", () => {
  it("accepts all 135 native details and both list contracts", () => {
    const responses = JSON.parse(readFileSync(responseFile!, "utf8"));
    let count = 0;
    let failures = 0;
    for (const [table, detailSchema, pageSchema] of [
      ["individual_support_requests", supportRequestDetailSchema, supportRequestPageSchema],
      ["institutional_support_requests", institutionalSupportRequestDetailSchema, institutionalSupportRequestPageSchema],
    ] as const) {
      failures += pageSchema.safeParse(responses[table].list).success ? 0 : 1;
      for (const detail of responses[table].details) {
        failures += detailSchema.safeParse(detail).success ? 0 : 1;
        count++;
      }
    }
    expect(count).toBe(135);
    expect(failures).toBe(0);
  });
});
