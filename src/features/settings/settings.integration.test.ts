import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const source = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");

describe("settings vertical slice integration", () => {
  const page = source("src/app/(protected)/dashboard/settings/page.tsx");
  const view = source(
    "src/features/settings/components/settings-page-view.tsx",
  );
  const contact = source(
    "src/features/settings/components/contact-settings.tsx",
  );
  const support = source(
    "src/features/settings/components/support-settings-panel.tsx",
  );
  const status = source(
    "src/features/settings/components/site-status-settings.tsx",
  );
  const modules = source(
    "src/features/settings/components/developer-modules-settings.tsx",
  );

  it("guards the page and normalizes admin-only tab queries on the server", () => {
    expect(page).toContain(
      'await requireDashboardPermission("settings.manage")',
    );
    expect(page).toContain("normalizeSettingsTab");
    expect(view).toContain("isAdmin && initialTab");
    expect(view).toContain("isDeveloper && initialTab");
    expect(view).not.toContain("display: none");
  });

  it("keeps each family in a focused component with loading error and saved states", () => {
    for (const component of [contact, support, status, modules]) {
      expect(component).toContain("loading");
      expect(component).toContain("loadError");
    }
    expect(contact).toContain("updateContactFamily");
    expect(support).toContain("useSupportModules");
    expect(support).not.toContain("<Dialog");
    expect(status).toContain("<Dialog");
    expect(modules).toContain("updateDashboardModules");
  });

  it("does not place API logic or secrets in presentation code", () => {
    for (const component of [view, contact, support, status, modules]) {
      expect(component).not.toMatch(/\bfetch\s*\(/);
      expect(component).not.toContain("BACKEND_API_URL");
      expect(component).not.toContain("cms_session");
      expect(component).not.toContain("authorization");
    }
  });

  it("no longer offers System Content in settings", () => {
    expect(view).not.toContain("SystemContent");
    expect(view).not.toContain('"content"');
  });

  it("updates critical state only after awaited backend success", () => {
    // Module writes are covered by the shared store behavioral regression tests.
    expect(support).toContain("useSupportModules");
    const statusMutation = status.slice(
      status.indexOf("const confirm = async"),
    );
    expect(statusMutation.indexOf("await updateSiteStatus")).toBeLessThan(
      statusMutation.indexOf("setStatus(result.status)"),
    );
    expect(support).toContain("disabled={saving || loading || savingModules || unavailable}");
    expect(status).toContain("if (!target || saving) return");
  });

  it("has no browser-visible sensitive contract vocabulary", () => {
    const rendered = [view, contact, support, status, modules].join("\n");
    for (const field of [
      "smtp_password",
      "client_secret",
      "private_key",
      "connection_string",
      "api_key",
    ])
      expect(rendered).not.toContain(field);
  });
});
