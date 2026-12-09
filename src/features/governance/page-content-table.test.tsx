import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PageContentTable, isBlockComplete } from "./page-content-table";
import { GovernancePageCard } from "./page-card";
import { PageDetailsDialog } from "./page-details-dialog";
import type { GovernancePage } from "./contracts";

const page: GovernancePage = {
  id: 12,
  title: "ترخيص الجمعية",
  slug: "license",
  description: "تراخيص ووثائق الجمعية",
  sort_order: 0,
  is_published: true,
  blocks: [
    {
      type: "book",
      title: "الترخيص الأول",
      url: "https://example.com/license.pdf",
    },
    {
      type: "book",
      title: "الترخيص الثاني",
      url: "https://example.com/second.pdf",
    },
    { type: "image", title: "صورة الترخيص", url: "" },
  ],
};

describe("governance page content catalogue", () => {
  it("renders metadata in an accessible dialog with its own save action", () => {
    const html = renderToStaticMarkup(
      <PageDetailsDialog page={page} onClose={vi.fn()} onSaved={vi.fn()} />,
    );
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('value="license"');
    expect(html).toContain('form="governance-page-details-form"');
    expect(html).toContain("حفظ بيانات الصفحة");
    expect(html).not.toContain("<table");
    expect(html).not.toContain("الترخيص الأول");
  });
  it("shows every item including repeated types, incomplete data and row actions", () => {
    const html = renderToStaticMarkup(
      <PageContentTable
        blocks={page.blocks}
        active={1}
        onEdit={vi.fn()}
        onMove={vi.fn()}
        onRemove={vi.fn()}
      />,
    );
    for (const title of [
      "الترخيص الأول",
      "الترخيص الثاني",
      "صورة الترخيص",
      "تحتاج استكمالًا",
    ])
      expect(html).toContain(title);
    expect(
      html.match(/<tbody>[\s\S]*<\/tbody>/)?.[0].match(/<tr/g),
    ).toHaveLength(3);
    for (const label of ["الترتيب", "العنصر", "النوع", "البيانات", "الإجراءات"])
      expect(html).toContain(`data-label="${label}"`);
    expect(html).toContain('aria-label="تعديل العنصر 2"');
    expect(html).toContain('aria-label="حذف العنصر 3"');
    expect(html).toContain('href="https://example.com/license.pdf"');
    expect(html).toContain('aria-label="فتح مرفق العنصر 2"');
    expect(html).not.toContain('aria-label="فتح مرفق العنصر 3"');
  });
  it("keeps the table present for an empty page", () => {
    const html = renderToStaticMarkup(
      <PageContentTable
        blocks={[]}
        active={null}
        onEdit={vi.fn()}
        onMove={vi.fn()}
        onRemove={vi.fn()}
      />,
    );
    expect(html).toContain("<table");
    expect(html).toContain("لا توجد عناصر بعد");
  });
  it("shows the real item count and separate content and settings links on the page card", () => {
    const html = renderToStaticMarkup(
      <GovernancePageCard
        page={page}
        busy={false}
        onRemove={vi.fn()}
        onEditDetails={vi.fn()}
      />,
    );
    expect(html).toContain("منشورة");
    expect(html).toContain("<b>3</b>");
    expect(html).toContain('href="/dashboard/governance/pages/12#page-items"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain("تعديل بيانات الصفحة");
    expect(html).not.toContain("#page-details");
  });
  it("identifies incomplete items before a hidden editor can be saved", () => {
    expect(isBlockComplete({ type: "article", body: "  " })).toBe(false);
    expect(isBlockComplete({ type: "article", body: "نص مكتمل" })).toBe(true);
    expect(isBlockComplete({ type: "image", url: "javascript:alert(1)" })).toBe(
      false,
    );
    expect(
      isBlockComplete({ type: "video", url: "https://youtu.be/video" }),
    ).toBe(true);
  });
});
