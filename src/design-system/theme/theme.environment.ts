import type { CSSProperties } from "react";

import type { ServerEnvironment } from "@/core/env/server";

type ThemeCustomProperties = CSSProperties &
  Record<`--${string}`, string | number>;

export function getThemeCustomProperties(
  environment: ServerEnvironment,
): ThemeCustomProperties {
  return {
    "--color-gold": environment.THEME_COLOR_GOLD,
    "--color-brown": environment.THEME_COLOR_BROWN,
    "--color-dark-teal": environment.THEME_COLOR_DARK_TEAL,
    "--color-teal": environment.THEME_COLOR_TEAL,
    "--color-green": environment.THEME_COLOR_GREEN,
    "--color-dark-green": environment.THEME_COLOR_DARK_GREEN,
    "--color-background": environment.THEME_COLOR_BACKGROUND,
    "--color-surface": environment.THEME_COLOR_SURFACE,
    "--color-surface-muted": environment.THEME_COLOR_SURFACE_MUTED,
    "--color-text": environment.THEME_COLOR_TEXT,
    "--color-text-muted": environment.THEME_COLOR_TEXT_MUTED,
    "--color-border": environment.THEME_COLOR_BORDER,
    "--color-primary": environment.THEME_COLOR_PRIMARY,
    "--color-primary-hover": environment.THEME_COLOR_PRIMARY_HOVER,
    "--color-primary-active": environment.THEME_COLOR_PRIMARY_ACTIVE,
    "--color-sidebar": environment.THEME_COLOR_SIDEBAR,
    "--color-sidebar-raised": environment.THEME_COLOR_SIDEBAR_RAISED,
    "--color-sidebar-text": environment.THEME_COLOR_SIDEBAR_TEXT,
    ...(environment.THEME_COLOR_SIDEBAR_ACTIVE_BACKGROUND && {
      "--color-sidebar-active-background":
        environment.THEME_COLOR_SIDEBAR_ACTIVE_BACKGROUND,
    }),
    "--font-main": 'var(--font-cairo), "Cairo", sans-serif',
  };
}
