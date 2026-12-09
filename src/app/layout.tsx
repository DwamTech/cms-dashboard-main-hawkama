import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { dashboardCopy } from "@/core/config/dashboard-copy";
import { serverEnv } from "@/core/env/server";
import "@/design-system/styles/globals.css";
import { getThemeCustomProperties } from "@/design-system/theme/theme.environment";
import { themeConfig } from "@/design-system/theme/theme.config";
import { DirectionProvider } from "@/shared/providers/direction-provider";
import { ThemeProvider } from "@/shared/providers/theme-provider";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
});

export const metadata: Metadata = {
  title: {
    default: dashboardCopy.app.name,
    template: `%s | ${dashboardCopy.app.name}`,
  },
  description: dashboardCopy.app.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang={dashboardCopy.app.language}
      dir={themeConfig.layout.direction}
      className={`${cairo.variable} ${cairo.className}`}
      style={getThemeCustomProperties(serverEnv)}
    >
      <body>
        <ThemeProvider>
          <DirectionProvider direction={themeConfig.layout.direction}>
            {children}
          </DirectionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
