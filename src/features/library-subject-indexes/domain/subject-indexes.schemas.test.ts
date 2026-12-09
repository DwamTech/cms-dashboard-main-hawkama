import { describe, expect, it } from "vitest";

import {
  subjectIndexDetailResponseSchema,
  subjectIndexItemDetailResponseSchema,
  subjectIndexesPageSchema,
  subjectIndexesQuerySchema,
  subjectIndexItemsQuerySchema,
  updateSubjectIndexItemSchema,
  updateSubjectIndexSchema,
} from "./subject-indexes.schemas";

const index = {
  id: "7",
  type: "subject_index",
  number: "12",
  code: "HAD-12",
  subject: "علوم الحديث",
  title_count: "3",
  volume_count: 4,
  cover_count: 5,
  pdf_url: null,
  created_at: "2026-08-01T12:00:00Z",
  updated_at: null,
};

const item = {
  id: 8,
  title: "عنوان الكتاب",
  attachments: null,
  publisher: "الناشر",
  edition: null,
  publication_year: "1447هـ",
  classification: null,
  notes: null,
  created_at: "2026-08-01T12:00:00Z",
  updated_at: "2026-08-02T12:00:00Z",
};

describe("subject indexes API schemas", () => {
  it("allows large pages for indexes and titles", () => {
    expect(subjectIndexesQuerySchema.parse({}).per_page).toBe(500);
    expect(subjectIndexItemsQuerySchema.parse({}).per_page).toBe(500);
    expect(subjectIndexesQuerySchema.parse({ per_page: 1000 }).per_page).toBe(1000);
    expect(subjectIndexItemsQuerySchema.safeParse({ per_page: 1001 }).success).toBe(false);
  });

  it("parses Laravel resource details and the standard paginator", () => {
    expect(
      subjectIndexDetailResponseSchema.parse({ data: index }),
    ).toMatchObject({
      id: 7,
      number: "12",
      title_count: 3,
      updated_at: null,
    });
    expect(subjectIndexItemDetailResponseSchema.parse({ data: item })).toEqual(
      item,
    );
    expect(
      subjectIndexesPageSchema.parse({
        data: [index],
        links: { first: null, last: null, prev: null, next: null },
        meta: {
          current_page: 1,
          last_page: 1,
          per_page: 20,
          total: 1,
          from: 1,
          to: 1,
        },
      }).meta.total,
    ).toBe(1);
  });

  it("accepts flexible index numbers and rejects empty values and item re-parenting", () => {
    expect(
      updateSubjectIndexSchema.safeParse({
        code: "HAD-13",
        number: "فقه-أ/1#ب",
      }).success,
    ).toBe(true);
    expect(updateSubjectIndexSchema.safeParse({ number: "   " }).success).toBe(
      false,
    );
    expect(
      updateSubjectIndexItemSchema.safeParse({
        title: "عنوان جديد",
        subject_index_id: 2,
      }).success,
    ).toBe(false);
  });
});
