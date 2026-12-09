import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SubjectIndexesListView } from "./subject-indexes-list-view";

const paginator = {
  data: [
    {
      id: 7,
      number: "12",
      code: "HAD-12",
      subject: "علوم الحديث",
      title_count: 3,
      volume_count: 4,
      cover_count: 5,
      pdf_url: null,
      created_at: "2026-08-01T12:00:00Z",
      updated_at: "2026-08-02T12:00:00Z",
    },
  ],
  links: { first: null, last: null, prev: null, next: null },
  meta: {
    current_page: 2,
    last_page: 3,
    per_page: 20,
    total: 41,
    from: 21,
    to: 40,
  },
};

describe("SubjectIndexesListView", () => {
  it("renders the server-side search, management columns, and preserved pagination", () => {
    const markup = renderToStaticMarkup(
      <SubjectIndexesListView
        paginator={paginator}
        query={{ search: "حديث", page: 2, per_page: 20 }}
      />,
    );
    expect(markup).toContain('name="search"');
    expect(markup).toContain("الموضوع");
    expect(markup).toContain("العناوين");
    expect(markup).toContain("آخر تحديث");
    expect(markup).toContain("علوم الحديث");
    expect(markup).toContain(
      "/dashboard/library-subject-indexes?search=%D8%AD%D8%AF%D9%8A%D8%AB",
    );
  });

  it("renders an empty search state instead of an empty table", () => {
    const markup = renderToStaticMarkup(
      <SubjectIndexesListView
        paginator={{
          ...paginator,
          data: [],
          meta: { ...paginator.meta, total: 0 },
        }}
        query={{ search: "غير موجود", page: 1, per_page: 20 }}
      />,
    );
    expect(markup).toContain("لا توجد نتائج مطابقة");
    expect(markup).not.toContain("<table");
  });

  it("uses Alpha labels and routes for alphabetical indexes", () => {
    const markup = renderToStaticMarkup(
      <SubjectIndexesListView
        paginator={paginator}
        query={{ type: "alpha_index", page: 2, per_page: 20 }}
      />,
    );

    expect(markup).toContain("إدارة الفهرس الألف بائي");
    expect(markup).toContain("الفهارس الألف بائية");
    expect(markup).toContain("/dashboard/library-alpha-indexes/7");
  });
});
