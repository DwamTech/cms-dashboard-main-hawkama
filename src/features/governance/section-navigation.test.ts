import { describe, expect, it } from "vitest";
import { withSectionPages } from "./section-navigation";

describe("section navigation", () => {
  it("adds pages without replacing shared links or exposing absent modules", () => {
    const links = [{ id: "programs", href: "/dashboard/programs", label: "Programs", children: [{id: "existing", href: "/dashboard/programs/existing", label: "Existing"}] }, { id: "library", href: "/dashboard/library", label: "Library" }];
    const result = withSectionPages(links, { programs: [{ id: 2, title: "Draft", slug: "draft", blocks: [], is_published: false, sort_order: 0 }], publications: [] }, false);
    expect(result[0]?.children?.find((item) => item.id === "programs-pages")?.href).toBe("/dashboard/programs/pages");
    expect(result[0]?.children?.map((item) => item.href)).not.toContain("/dashboard/programs/materials");
    expect(result[0]?.href).toBe("/dashboard/programs");
    expect(result[0]?.children?.map((item) => item.id)).toContain("existing");
    expect(result[0]?.children?.map((item) => item.href)).toContain("/dashboard/programs/pages/2");
    expect(result[1]?.href).toBe("/dashboard/library");
    expect(result[1]?.children?.map((item) => item.href)).toContain("/dashboard/publications/pages/new");
    expect(withSectionPages([], { programs: [], publications: [] }, false)).toEqual([]);
  });
  it("preserves the Tourist Mecca landing and materials links", () => {
    const [programs] = withSectionPages(
      [{ id: "programs", href: "/dashboard/programs", label: "Programs" }],
      { programs: [], publications: [] },
      true,
    );
    expect(programs?.children?.find((item) => item.id === "programs-pages")?.href).toBe("/dashboard/programs");
    expect(programs?.children?.map((item) => item.href)).toContain("/dashboard/programs/materials");
  });
});
