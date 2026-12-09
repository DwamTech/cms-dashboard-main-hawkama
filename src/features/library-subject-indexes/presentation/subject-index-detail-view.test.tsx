import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SubjectIndexDetailView } from "./subject-index-detail-view";
import { alphaIndexRouteContext } from "../domain/subject-index-route-context";

describe("SubjectIndexDetailView", () => {
  it("uses its Alpha route context for nested links", () => {
    const markup = renderToStaticMarkup(
      <SubjectIndexDetailView
        subjectIndex={{ id: 7, type: "alpha_index", number: "12", code: "A-12", subject: "Alpha", title_count: 0, volume_count: 0, cover_count: 0, pdf_url: null, created_at: null, updated_at: null }}
        items={{ data: [], links: { first: null, last: null, prev: null, next: null }, meta: { current_page: 1, last_page: 1, per_page: 20, total: 0, from: null, to: null } }}
        itemQuery={{ type: "alpha_index", page: 1, per_page: 20 }}
        routeContext={alphaIndexRouteContext}
      />,
    );
    expect(markup).toContain("/dashboard/library-alpha-indexes/7/edit");
    expect(markup).toContain("/dashboard/library-alpha-indexes/7/items/new");
    expect(markup).not.toContain("/dashboard/library-subject-indexes/7/edit");
  });

  it("renders nested item search and the external attachments field", () => {
    const markup = renderToStaticMarkup(
      <SubjectIndexDetailView
        subjectIndex={{
          id: 7,
          number: "12",
          code: "HAD-12",
          subject: "علوم الحديث",
          title_count: 3,
          volume_count: 4,
          cover_count: 5,
          pdf_url: null,
          created_at: null,
          updated_at: null,
        }}
        items={{
          data: [
            {
              id: 8,
              title: "عنوان الكتاب",
              attachments: "ملحق",
              publisher: "الناشر",
              edition: null,
              publication_year: null,
              classification: null,
              notes: null,
              created_at: null,
              updated_at: null,
            },
          ],
          links: { first: null, last: null, prev: null, next: null },
          meta: {
            current_page: 1,
            last_page: 1,
            per_page: 20,
            total: 1,
            from: 1,
            to: 1,
          },
        }}
        itemQuery={{ search: "كتاب", page: 1, per_page: 20 }}
      />,
    );
    expect(markup).toContain('name="item_search"');
    expect(markup).toContain("العنوان وملحقاته");
    expect(markup).toContain("ملحق");
    expect(markup).toContain("إضافة عنوان/كتاب");
  });
});
