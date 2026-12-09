import { withDisplayDigits } from "@/shared/lib/arabic-format";
import type {
  SubjectIndex,
  SubjectIndexItem,
  SubjectIndexItemFormValues,
  SubjectIndexFormValues,
} from "../domain/subject-indexes.contracts";

export function formatSubjectIndexDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function subjectIndexFormValues(
  subjectIndex: SubjectIndex,
): SubjectIndexFormValues {
  return {
    number: String(subjectIndex.number),
    code: subjectIndex.code,
    subject: subjectIndex.subject,
    title_count: String(subjectIndex.title_count),
    volume_count: String(subjectIndex.volume_count),
    cover_count: String(subjectIndex.cover_count),
  };
}

export function subjectIndexItemFormValues(
  item: SubjectIndexItem,
): SubjectIndexItemFormValues {
  return {
    title: item.title,
    attachments: item.attachments ?? "",
    publisher: item.publisher ?? "",
    edition: item.edition ?? "",
    publication_year: item.publication_year ?? "",
    classification: item.classification ?? "",
    notes: item.notes ?? "",
  };
}
