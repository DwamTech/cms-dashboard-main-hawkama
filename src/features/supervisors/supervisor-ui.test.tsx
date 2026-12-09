import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  allModulesOn,
  type DashboardModuleStates,
} from "@/core/config/dashboard-module-keys";
import { SupervisorModuleChips } from "./components/supervisor-module-chips";
import { SupervisorModulePicker } from "./components/supervisor-module-picker";
import { grantModule, supervisorModules } from "./supervisor-modules";

const off = (...keys: string[]) =>
  ({
    ...allModulesOn,
    ...Object.fromEntries(keys.map((key) => [key, false])),
  }) as DashboardModuleStates;
const byId = (id: string) => supervisorModules.find((m) => m.id === id)!;
const picker = (
  states: DashboardModuleStates,
  value: Parameters<typeof SupervisorModulePicker>[0]["value"] = [],
) =>
  renderToStaticMarkup(
    <SupervisorModulePicker
      states={states}
      value={value}
      onChange={() => {}}
    />,
  );

describe("module picker", () => {
  it("lists a module only while it is switched on", () => {
    const all = picker(allModulesOn);
    const withoutComments = picker(off("comments"));
    expect(all).toContain(byId("comments").label(allModulesOn));
    expect(withoutComments).not.toContain(byId("comments").label(allModulesOn));
    expect(all.match(/type="checkbox"/g)?.length).toBeGreaterThan(
      withoutComments.match(/type="checkbox"/g)?.length ?? 0,
    );
  });

  it("never shows permission keys, administrator-only or deferred items", () => {
    const html = picker(allModulesOn);
    expect(html).not.toMatch(/[a-z_]+\.(manage|view)/);
    expect(html).not.toContain("supervisors");
    expect(html).not.toContain("SEO");
  });

  it("explains an empty catalog instead of rendering an empty grid", () => {
    const none = Object.fromEntries(
      Object.keys(allModulesOn).map((key) => [key, false]),
    ) as unknown as DashboardModuleStates;
    // support, reports and settings are part of every dashboard, so build a state with none offered
    const html = renderToStaticMarkup(
      <SupervisorModulePicker
        states={none}
        value={[]}
        onChange={() => {}}
        offered={() => false}
      />,
    );
    expect(html).toContain("لا توجد وحدات مفعّلة");
    expect(html).not.toContain("<ul");
  });

  it("marks sensitive and partly granted modules, and counts the choice", () => {
    const html = picker(allModulesOn, ["pages.view", "articles.manage"]);
    expect(html).toContain("حساسة");
    expect(html).toContain("صلاحيات جزئية");
    expect(html).toContain("2</strong>");
    expect(html).toContain("تحديد الكل");
    expect(html).toContain("مسح الاختيار");
  });

  it("shows the explicit donation grants only once the donations module is chosen", () => {
    expect(picker(allModulesOn)).not.toContain("قرارات مطابقة التبرعات");
    expect(picker(allModulesOn, grantModule([], byId("donations")))).toContain(
      "قرارات مطابقة التبرعات",
    );
  });
});

describe("module chips", () => {
  it("says what each kind of account can open", () => {
    const base = { states: allModulesOn };
    expect(
      renderToStaticMarkup(
        <SupervisorModuleChips role="admin" permissions={[]} {...base} />,
      ),
    ).toContain("وصول كامل");
    expect(
      renderToStaticMarkup(
        <SupervisorModuleChips
          role="editor"
          permissions={["dashboard.view"]}
          {...base}
        />,
      ),
    ).toContain("الصفحات الأساسية فقط");
  });

  it("caps the visible chips and marks modules that are switched off", () => {
    const permissions = [
      ...grantModule([], byId("articles")),
      ...grantModule([], byId("gallery")),
      ...grantModule([], byId("comments")),
      ...grantModule([], byId("support")),
    ];
    const html = renderToStaticMarkup(
      <SupervisorModuleChips
        role="editor"
        permissions={permissions}
        states={off("comments")}
        max={3}
      />,
    );
    expect(html).toContain("+1");
    const dormant = renderToStaticMarkup(
      <SupervisorModuleChips
        role="editor"
        permissions={grantModule([], byId("comments"))}
        states={off("comments")}
      />,
    );
    expect(dormant).toContain("الوحدة متوقفة حاليًا");
  });
});
