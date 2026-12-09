import { ARABIC_DISPLAY_LOCALE } from "@/shared/lib/arabic-format";

const previewableMimeTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const guideWeekdays = [
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
] as const;

const guideTimeFormatter = new Intl.DateTimeFormat(ARABIC_DISPLAY_LOCALE, {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "UTC",
});

export function formatGuideDetailDate(
  value: unknown,
  includeTime = false,
): string {
  if (typeof value !== "string" || !value.trim()) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(ARABIC_DISPLAY_LOCALE, {
    dateStyle: "medium",
    ...(includeTime ? { timeStyle: "short" } : {}),
  }).format(date);
}

export function isPreviewableGuideAttachment(mimeType?: string | null): boolean {
  return previewableMimeTypes.has(mimeType?.toLowerCase().trim() ?? "");
}

export function formatGuideWeekday(value: unknown): string {
  const weekday = typeof value === "number" ? value : Number(value);
  return Number.isInteger(weekday) ? guideWeekdays[weekday] ?? "—" : "—";
}

export function formatGuideAvailabilityTime(value: unknown): string {
  if (typeof value !== "string") return "—";
  const match = value.match(/^(\d{2}):(\d{2})(?::\d{2})?$/);
  if (!match) return "—";
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return "—";
  return guideTimeFormatter.format(new Date(Date.UTC(1970, 0, 1, hours, minutes)));
}
