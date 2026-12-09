import type {
  SubjectIndex,
  SubjectIndexItem,
  SubjectIndexItemFormValues,
  SubjectIndexFormValues,
  LibraryIndexType,
} from "../domain/subject-indexes.contracts";

export type FormFieldErrors = Record<string, string[]>;

function nullableValue(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function validateSubjectIndexForm(
  values: SubjectIndexFormValues,
): FormFieldErrors {
  const errors: FormFieldErrors = {};
  const number = values.number.trim();
  if (number.length === 0 || number.length > 64)
    errors.number = ["أدخل معرف الفهرس، بحد أقصى 64 حرفًا."];
  if (!values.code.trim()) errors.code = ["الرمز مطلوب."];
  if (!values.subject.trim()) errors.subject = ["الموضوع مطلوب."];
  for (const key of ["title_count", "volume_count", "cover_count"] as const) {
    if (!/^\d+$/.test(values[key]) || Number(values[key]) < 0)
      errors[key] = ["أدخل عدداً صحيحاً غير سالب."];
  }
  return errors;
}

function editableSubjectIndexFields(values: SubjectIndexFormValues) {
  return {
    number: values.number.trim(),
    code: values.code.trim(),
    subject: values.subject.trim(),
    title_count: Number(values.title_count),
    volume_count: Number(values.volume_count),
    cover_count: Number(values.cover_count),
  };
}

export function createSubjectIndexPayload(
  values: SubjectIndexFormValues,
  type: LibraryIndexType = "subject_index",
): Omit<SubjectIndex, "id" | "created_at" | "updated_at" | "pdf_url" | "word_url"> {
  return {
    type,
    ...editableSubjectIndexFields(values),
  };
}

export function updateSubjectIndexPayload(
  values: SubjectIndexFormValues,
): Pick<
  SubjectIndex,
  "number" | "code" | "subject" | "title_count" | "volume_count" | "cover_count"
> {
  return editableSubjectIndexFields(values);
}

export function subjectIndexItemPayload(
  values: SubjectIndexItemFormValues,
): Omit<SubjectIndexItem, "id" | "created_at" | "updated_at"> {
  return {
    title: values.title.trim(),
    attachments: nullableValue(values.attachments),
    publisher: nullableValue(values.publisher),
    edition: nullableValue(values.edition),
    publication_year: nullableValue(values.publication_year),
    classification: nullableValue(values.classification),
    notes: nullableValue(values.notes),
  };
}
