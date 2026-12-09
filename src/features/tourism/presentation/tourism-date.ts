import { withDisplayDigits } from "@/shared/lib/arabic-format";
const dateFormatter = new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), {
  dateStyle: "medium",
  timeZone: "Africa/Cairo",
});

const dateTimeFormatter = new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Cairo",
});

export function formatTourismDate(value: string | null | undefined, includeTime = false): string {
  if (!value) return "—";
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const parsed = new Date(dateOnly ? `${value}T12:00:00Z` : value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return (includeTime ? dateTimeFormatter : dateFormatter).format(parsed);
}
