import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { disabledDashboardModuleFlags as flags } from "@/core/config/dashboard-module-flags";
import { apiSuccess, apiFailure } from "@/core/api/api-response";
import type { ServerApiClient } from "@/core/api/server-api-client.core";
import { SupervisorModulePicker } from "@/features/supervisors/components/supervisor-module-picker";
import { allModulesOn } from "@/core/config/dashboard-module-keys";
import { verifyContentGrants } from "@/features/supervisors/module-grant-guard.core";
import {
  supportedSettingKeys,
  contentPermissionEnabled,
} from "./module-availability";
import {
  supportSettingKeys,
  supportSettingsSchema,
} from "./settings.contracts";
const settings = supportSettingsSchema.parse({
  site_status: "open",
  ...Object.fromEntries(supportSettingKeys.map((key) => [key, true])),
});
describe("Bin Qasim module availability and supervisor grants", () => {
  it("keeps supported disabled modules manageable and excludes modules without navigation support", () => {
    expect(supportedSettingKeys(flags)).toEqual([
      "individual_support_enabled",
      "institutional_support_enabled",
      // Feedback has a public switch in every deployment now.
      "module_feedback_enabled",
      "module_articles_enabled",
      "module_visuals_enabled",
      "module_galleries_enabled",
    ]);
    expect(supportedSettingKeys(flags)).toContain("module_articles_enabled");
    expect(
      contentPermissionEnabled("articles.manage", flags, {
        ...settings,
        module_articles_enabled: false,
      }),
    ).toBe(false);
  });
  it("offers only enabled modules without mutating an existing hidden grant", () => {
    const value = ["articles.manage", "visuals.manage"] as const;
    const before = JSON.stringify(value);
    const html = renderToStaticMarkup(
      <SupervisorModulePicker
        states={allModulesOn}
        value={value}
        onChange={() => {}}
        offered={(module) =>
          contentPermissionEnabled(module.primary, flags, {
            ...settings,
            module_articles_enabled: false,
          })
        }
      />,
    );
    expect(html).not.toContain("الأخبار");
    expect(html).toContain("المرئيات");
    expect(JSON.stringify(value)).toBe(before);
  });
  it("fails closed while settings are unknown and follows subsequent activation changes", () => {
    expect(contentPermissionEnabled("articles.manage", flags)).toBe(false);
    expect(contentPermissionEnabled("articles.manage", flags, settings)).toBe(
      true,
    );
    expect(
      contentPermissionEnabled(
        "articles.manage",
        { ...flags, articles: false },
        settings,
      ),
    ).toBe(false);
  });
  it("retains a shared permission when an alternative supported module is active", () => {
    expect(
      contentPermissionEnabled(
        "books.manage",
        { ...flags, governance: false, library: true },
        settings,
      ),
    ).toBe(true);
    expect(
      contentPermissionEnabled(
        "books.manage",
        { ...flags, governance: false, library: true },
        { ...settings, module_library_enabled: false },
      ),
    ).toBe(false);
  });
  it("rechecks fresh settings on creation and rejects a newly disabled grant", async () => {
    const request = vi
      .fn()
      .mockResolvedValue(
        apiSuccess({ ...settings, module_articles_enabled: false }),
      );
    const response = await verifyContentGrants(
      new Request("http://local/api/supervisors", {
        method: "POST",
        body: JSON.stringify({ dashboard_permissions: ["articles.manage"] }),
      }),
      { request } as unknown as ServerApiClient,
      "synthetic-token",
      flags,
    );
    expect(response?.status).toBe(422);
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("permits unchanged stored dormant grants on editing and blocks newly added ones", async () => {
    const request = vi.fn().mockImplementation(async (url: string) =>
      url.includes("settings")
        ? apiSuccess({
            ...settings,
            module_articles_enabled: false,
            module_visuals_enabled: false,
          })
        : apiSuccess({ dashboard_permissions: ["articles.manage"] }),
    );
    const client = { request } as unknown as ServerApiClient;
    const input = (permissions: string[]) =>
      new Request("http://local/api/supervisors/2", {
        method: "PATCH",
        body: JSON.stringify({ dashboard_permissions: permissions }),
      });
    expect(
      await verifyContentGrants(
        input(["articles.manage"]),
        client,
        "synthetic-token",
        flags,
        "2",
      ),
    ).toBeUndefined();
    expect(
      (
        await verifyContentGrants(
          input(["articles.manage", "visuals.manage"]),
          client,
          "synthetic-token",
          flags,
          "2",
        )
      )?.status,
    ).toBe(422);
  });
  it("does not treat unavailable or forbidden settings as permission to grant content access", async () => {
    const request = vi
      .fn()
      .mockResolvedValue(apiFailure("AUTH_FORBIDDEN", { status: 403 }));
    const result = await verifyContentGrants(
      new Request("http://local/api/supervisors", {
        method: "POST",
        body: JSON.stringify({ dashboard_permissions: ["articles.manage"] }),
      }),
      { request } as unknown as ServerApiClient,
      "synthetic-token",
      flags,
    );
    expect(result?.status).toBe(403);
  });
});
