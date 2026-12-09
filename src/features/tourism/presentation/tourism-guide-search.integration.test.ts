import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("Admin Tourism guide name search", () => {
  const view = read("src/features/tourism/presentation/tourism-admin-view.tsx");
  const client = read("src/features/tourism/application/tourism-admin.client.ts");
  const route = read("src/app/api/tourism/guides/route.ts");

  it("provides an Arabic search and clear-results state without a page reload", () => {
    expect(view).toContain("البحث باسم المرشد");
    expect(view).toContain("setAppliedSearch(search.trim())");
    expect(view).toContain("مسح البحث");
    expect(view).toContain("لا توجد نتائج مطابقة");
    expect(view).toContain("controller.signal.aborted");
  });

  it("passes trimmed search through the same-origin client and authenticated BFF", () => {
    expect(client).toContain('params.set("search", search.trim())');
    expect(route).toContain('searchParams.get("search")?.trim()');
    expect(route).toContain('query: { search }');
  });
});
