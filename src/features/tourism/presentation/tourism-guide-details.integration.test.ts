import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("Tourism guide details", () => {
  it("keeps long values inside responsive metadata cards", () => {
    const css = source("src/features/tourism/presentation/tourism-admin.module.css");
    expect(css).toContain(".metadata div { min-inline-size: 0;");
    expect(css).toContain("overflow-wrap: anywhere");
  });

  it("uses the protected BFF flow for preview and preserves downloads", () => {
    const page = source("src/features/tourism/presentation/tourism-admin-view.tsx");
    const proxy = source("src/features/join-applications/join-application-attachment-proxy.ts");
    expect(page).toContain('credentials: "same-origin"');
    expect(page).toContain("URL.createObjectURL");
    expect(page).toContain("URL.revokeObjectURL");
    expect(page).toContain("تعذر فتح المرفق.");
    expect(page).toContain("معاينة");
    expect(page).toContain("تحميل");
    expect(proxy).toContain("if (!token)");
    expect(proxy).toContain('"cache-control": "private, no-store, max-age=0"');
  });
});
