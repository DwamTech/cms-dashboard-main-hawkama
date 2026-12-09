/**
 * The dashboard shows English (Latin) digits everywhere, in every deployment:
 * numbers, dates, counters and anything typed with Arabic-Indic digits.
 */
const englishDigits = () => true;
export function withDisplayDigits(locale = "ar-EG"): string {
  return new Intl.Locale(locale, {
    calendar: "gregory",
    numberingSystem: englishDigits() ? "latn" : "arab",
  }).toString();
}
export const ARABIC_DISPLAY_LOCALE = withDisplayDigits("ar-EG");
export function toEnglishDigits(value: string | number | bigint): string {
  return String(value).replace(/[٠-٩۰-۹]/g, (digit) =>
    String(digit.charCodeAt(0) - (digit >= "۰" ? 0x6f0 : 0x660)),
  );
}
export function displayDigits(value: string | number | bigint): string {
  return englishDigits() ? toEnglishDigits(value) : String(value);
}

const arabicDigits = [
  "٠",
  "١",
  "٢",
  "٣",
  "٤",
  "٥",
  "٦",
  "٧",
  "٨",
  "٩",
] as const;

export function toArabicDigits(value: string | number | bigint): string {
  if (englishDigits()) return toEnglishDigits(value);
  return String(value).replace(
    /\d/g,
    (digit) => arabicDigits[Number(digit)] ?? digit,
  );
}

export function formatArabicNumber(
  value: number | bigint,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(ARABIC_DISPLAY_LOCALE, options).format(value);
}

export function formatArabicFileSize(
  bytes: number,
  fractionDigits = 2,
): string {
  const safeBytes = Number.isFinite(bytes) ? Math.max(0, bytes) : 0;
  const megabyte = 1024 * 1024;

  if (safeBytes < megabyte) {
    return `${formatArabicNumber(Math.max(1, Math.round(safeBytes / 1024)))} KB`;
  }

  return `${formatArabicNumber(safeBytes / megabyte, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })} MB`;
}

export function formatArabicDate(
  value: string | number | Date,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(ARABIC_DISPLAY_LOCALE, options).format(
    new Date(value),
  );
}
