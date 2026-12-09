import { describe, expect, it } from "vitest";
import {
  allModulesOn,
  dashboardModuleCatalog,
  dashboardModuleKeys,
  optInModuleKeys,
} from "./dashboard-module-keys";

describe("developer module catalog", () => {
  it("lists every module exactly once in the developer tab", () => {
    const listed = dashboardModuleCatalog.flatMap((group) =>
      group.items.map((item) => item.key),
    );
    expect([...listed].sort()).toEqual([...dashboardModuleKeys].sort());
    expect(new Set(listed).size).toBe(listed.length);
  });
  it("does not advertise new runtime modules to an older backend", () => {
    expect(dashboardModuleKeys.filter((key) => !allModulesOn[key])).toEqual(
      optInModuleKeys,
    );
    expect(Object.keys(allModulesOn)).toHaveLength(dashboardModuleKeys.length);
  });
});
