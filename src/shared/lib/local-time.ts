/*
 * The deployment's local clock, from the env file (same idea as the backend's
 * App\Support\LocalTime):
 *
 *   NEXT_PUBLIC_APP_COUNTRY=SA            → Asia/Riyadh
 *   NEXT_PUBLIC_APP_TIMEZONE=Asia/Dubai   → optional exact override
 *
 * Unknown or empty values fall back to Asia/Riyadh.
 */

/** Countries with one time zone (ISO 3166-1 alpha-2 → IANA zone). */
export const countryTimezones: Readonly<Record<string, string>> = {
  SA: "Asia/Riyadh",
  AE: "Asia/Dubai",
  KW: "Asia/Kuwait",
  QA: "Asia/Qatar",
  BH: "Asia/Bahrain",
  OM: "Asia/Muscat",
  YE: "Asia/Aden",
  IQ: "Asia/Baghdad",
  JO: "Asia/Amman",
  SY: "Asia/Damascus",
  LB: "Asia/Beirut",
  EG: "Africa/Cairo",
  SD: "Africa/Khartoum",
  LY: "Africa/Tripoli",
  TN: "Africa/Tunis",
  DZ: "Africa/Algiers",
  MA: "Africa/Casablanca",
  MR: "Africa/Nouakchott",
  SO: "Africa/Mogadishu",
  DJ: "Africa/Djibouti",
  TR: "Europe/Istanbul",
  PK: "Asia/Karachi",
  IN: "Asia/Kolkata",
  BD: "Asia/Dhaka",
  GB: "Europe/London",
  FR: "Europe/Paris",
  DE: "Europe/Berlin",
};

export const DEFAULT_TIMEZONE = "Asia/Riyadh";

function isTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function resolveTimezone(
  country: string | undefined,
  override: string | undefined,
): string {
  const exact = override?.trim();
  if (exact && isTimezone(exact)) return exact;
  const zone = countryTimezones[country?.trim().toUpperCase() ?? ""];
  return zone ?? DEFAULT_TIMEZONE;
}

/** Read literally so Next.js inlines the values at build time. */
export const localTimezone = resolveTimezone(
  process.env.NEXT_PUBLIC_APP_COUNTRY,
  process.env.NEXT_PUBLIC_APP_TIMEZONE,
);

/** Today's date in the local time zone, as YYYY-MM-DD. */
export function localToday(
  now: Date = new Date(),
  timeZone: string = localTimezone,
): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}
