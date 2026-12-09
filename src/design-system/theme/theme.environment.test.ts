import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { validateServerEnvironment } from "@/core/env/server.schema";
import { getThemeCustomProperties } from "./theme.environment";

describe("getThemeCustomProperties", () => {
  it("maps validated environment colors to the root CSS tokens", () => {
    const environment = validateServerEnvironment({
      THEME_COLOR_GOLD: "#AABBCC",
      THEME_COLOR_GREEN: "#123456",
    });
    const properties = getThemeCustomProperties(environment);

    expect(properties["--color-gold"]).toBe("#AABBCC");
    expect(properties["--color-green"]).toBe("#123456");
    expect(properties["--color-border"]).toBe("#DCE2D7");
    expect(properties["--color-primary"]).toBe("#123456");
    expect(properties["--color-sidebar"]).toBe("#01231C");
    expect(properties["--font-main"]).toContain("--font-cairo");
  });

  it("does not reset environment colors inside the light theme boundary", () => {
    const themeCss = readFileSync(
      new URL("../styles/theme.css", import.meta.url),
      "utf8",
    );

    expect(themeCss).not.toMatch(/\[data-theme=["']light["']\]/);
    expect(themeCss).toMatch(/^:root\s*\{/);
  });

  it("exposes a solid sidebar active background only when configured", () => {
    const defaults = getThemeCustomProperties(validateServerEnvironment({}));
    const themed = getThemeCustomProperties(
      validateServerEnvironment({
        THEME_COLOR_SIDEBAR_ACTIVE_BACKGROUND: "#185B57",
      }),
    );

    expect(defaults).not.toHaveProperty("--color-sidebar-active-background");
    expect(themed).toEqual({
      ...defaults,
      "--color-sidebar-active-background": "#185B57",
    });
  });
});
