import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

function source(path: string): string {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

describe("library subject indexes vertical slice", () => {
  it("keeps the Admin BFF behind the dedicated module flag and origin guard", () => {
    for (const route of [
      "src/app/api/library-subject-indexes/route.ts",
      "src/app/api/library-subject-indexes/[id]/route.ts",
      "src/app/api/library-subject-indexes/[id]/items/route.ts",
      "src/app/api/library-subject-indexes/[id]/items/[itemId]/route.ts",
    ]) {
      const content = source(route);
      expect(content).toContain("unavailableSubjectIndexesResponse");
      expect(content).toContain("createAuthBffRequestContext(request).token");
      expect(content).toContain("unsafeSubjectIndexesMutationResponse");
    }
  });

  it("keeps Laravel paths and bearer tokens out of browser code", () => {
    const client = source(
      "src/features/library-subject-indexes/application/subject-indexes.client.ts",
    );
    expect(client).not.toContain("/admin/library-subject-indexes");
    expect(client).not.toMatch(/authorization|bearer|cms_session/i);
    expect(
      source(
        "src/features/library-subject-indexes/domain/subject-indexes.contracts.ts",
      ),
    ).not.toContain("title_addendum");
  });

  it("keeps the index number editable as a structured text identifier", () => {
    const form = source(
      "src/features/library-subject-indexes/presentation/subject-index-form.tsx",
    );
    expect(form).toContain('type="text"');
    expect(form).not.toContain("disabled={editing}");
    expect(form).not.toContain("readOnly={editing}");
    expect(
      source(
        "src/features/library-subject-indexes/application/subject-indexes.form.ts",
      ),
    ).toContain("number.length === 0 || number.length > 64");
  });

  it("keeps every Alpha nested page under the independent Alpha feature guard", () => {
    const layout = source(
      "src/app/(protected)/dashboard/library-alpha-indexes/layout.tsx",
    );
    expect(layout).toContain(
      'requireDashboardModuleEnabled("libraryAlphaIndexes")',
    );
    for (const page of [
      "src/app/(protected)/dashboard/library-alpha-indexes/page.tsx",
      "src/app/(protected)/dashboard/library-alpha-indexes/new/page.tsx",
      "src/app/(protected)/dashboard/library-alpha-indexes/[id]/page.tsx",
      "src/app/(protected)/dashboard/library-alpha-indexes/[id]/edit/page.tsx",
      "src/app/(protected)/dashboard/library-alpha-indexes/[id]/items/new/page.tsx",
      "src/app/(protected)/dashboard/library-alpha-indexes/[id]/items/[itemId]/edit/page.tsx",
    ]) {
      expect(source(page)).toContain(
        'requireDashboardPermission("library_subject_indexes.manage")',
      );
    }
  });
});
