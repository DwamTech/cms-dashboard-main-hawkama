import { describe, expect, it } from "vitest";

import {
  createSubjectIndexPayload,
  subjectIndexItemPayload,
  updateSubjectIndexPayload,
  validateSubjectIndexForm,
} from "./subject-indexes.form";

const form = {
  number: "12",
  code: "HAD-12",
  subject: "علوم الحديث",
  title_count: "3",
  volume_count: "4",
  cover_count: "5",
};

describe("subject indexes form payloads", () => {
  it("keeps flexible index numbers as trimmed strings in create and update payloads", () => {
    expect(
      createSubjectIndexPayload({ ...form, number: " فقه-أ/1#ب " }),
    ).toMatchObject({
      number: "فقه-أ/1#ب",
    });
    expect(
      updateSubjectIndexPayload({ ...form, number: "A&B (2026)" }),
    ).toMatchObject({
      number: "A&B (2026)",
    });
    expect(validateSubjectIndexForm({ ...form, number: "1-1-2" })).toEqual({});
  });

  it.each(["", "   ", "x".repeat(65)])(
    "rejects an empty or oversized index number: %s",
    (number) => {
      expect(validateSubjectIndexForm({ ...form, number })).toHaveProperty(
        "number",
      );
    },
  );

  it("uses attachments and nullable optional item fields without a parent id", () => {
    const payload = subjectIndexItemPayload({
      title: "عنوان",
      attachments: "ملحق",
      publisher: "",
      edition: "",
      publication_year: "1447هـ",
      classification: "",
      notes: "",
    });
    expect(payload).toEqual({
      title: "عنوان",
      attachments: "ملحق",
      publisher: null,
      edition: null,
      publication_year: "1447هـ",
      classification: null,
      notes: null,
    });
    expect(payload).not.toHaveProperty("subject_index_id");
  });
});
