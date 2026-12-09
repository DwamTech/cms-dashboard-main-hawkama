import { describe, expect, it } from "vitest";
import { withGovernancePages } from "./navigation";
import type { GovernancePage } from "./contracts";

describe("governance page navigation", () => {
  const page: GovernancePage = {
    id: 7,
    title: "السياسات",
    slug: "policies",
    description: null,
    blocks: [],
    sort_order: 0,
    is_published: false,
  };
  it("adds draft and published pages with editing links and hides legacy document management", () => {
    const result = withGovernancePages(
      [{ id: "books", href: "/dashboard/governance", label: "إدارة الحوكمة" }],
      [page],
    );
    expect(result[0]?.children).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          label: "السياسات (مسودة)",
          href: "/dashboard/governance/pages/7",
        }),
      ]),
    );
    expect(
      result[0]?.children?.some(
        (item) => item.href === "/dashboard/governance/documents",
      ),
    ).toBe(false);
    expect(
      withGovernancePages(result, [
        { ...page, title: "اللوائح", is_published: true },
      ])[0]?.children?.filter((x) => x.id === "governance-page-7"),
    ).toEqual([expect.objectContaining({ label: "اللوائح" })]);
  });
  it("does not add a governance section for an actor without access", () => {
    const navigation = [{ id: "home", href: "/dashboard", label: "الرئيسية" }];
    expect(withGovernancePages(navigation, [page])).toEqual(navigation);
  });
});
