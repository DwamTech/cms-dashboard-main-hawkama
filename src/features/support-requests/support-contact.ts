/**
 * Contact phone normalisation for the support tables (call / WhatsApp / copy).
 *
 * Stored numbers come from several sources (the public form stores +973XXXXXXXX, imported WordPress records keep
 * whatever the applicant typed). This turns one stored value into a dialable E.164 number, decides whether it is a
 * mobile number that can reasonably be opened in WhatsApp, and refuses anything it cannot prove — it never guesses
 * digits. Pure and dependency-free so it is unit-tested exhaustively.
 */

export type ContactCountry = {
  /** ITU calling code, digits only. */
  code: string;
  iso: string;
  name: string;
  /** National significant number length (without trunk 0). */
  length: number;
  /** National mobile ranges; numbers outside are treated as landlines. */
  mobile: RegExp;
};

/** Bahrain first (default country), then the GCC and the most common applicant nationalities. */
export const contactCountries: readonly ContactCountry[] = [
  {
    code: "973",
    iso: "BH",
    name: "البحرين",
    length: 8,
    mobile: /^(3\d|6[3689])/,
  },
  { code: "966", iso: "SA", name: "السعودية", length: 9, mobile: /^5/ },
  { code: "971", iso: "AE", name: "الإمارات", length: 9, mobile: /^5[0-8]/ },
  { code: "965", iso: "KW", name: "الكويت", length: 8, mobile: /^[4569]/ },
  { code: "974", iso: "QA", name: "قطر", length: 8, mobile: /^[3567]/ },
  { code: "968", iso: "OM", name: "عُمان", length: 8, mobile: /^[79]/ },
  { code: "20", iso: "EG", name: "مصر", length: 10, mobile: /^1[0125]/ },
  { code: "962", iso: "JO", name: "الأردن", length: 9, mobile: /^7[789]/ },
  { code: "964", iso: "IQ", name: "العراق", length: 10, mobile: /^7/ },
  { code: "963", iso: "SY", name: "سوريا", length: 9, mobile: /^9/ },
  { code: "967", iso: "YE", name: "اليمن", length: 9, mobile: /^7/ },
  { code: "249", iso: "SD", name: "السودان", length: 9, mobile: /^9/ },
  { code: "91", iso: "IN", name: "الهند", length: 10, mobile: /^[6-9]/ },
  { code: "92", iso: "PK", name: "باكستان", length: 10, mobile: /^3/ },
  { code: "880", iso: "BD", name: "بنغلاديش", length: 10, mobile: /^1/ },
  { code: "63", iso: "PH", name: "الفلبين", length: 10, mobile: /^9/ },
  { code: "94", iso: "LK", name: "سريلانكا", length: 9, mobile: /^7/ },
  { code: "977", iso: "NP", name: "نيبال", length: 10, mobile: /^9[78]/ },
  { code: "44", iso: "GB", name: "المملكة المتحدة", length: 10, mobile: /^7/ },
];

const defaultCountry = contactCountries[0]!;

export type ContactPhone = {
  /** +97336123456 */
  e164: string;
  /** 97336123456 — the form wa.me expects */
  international: string;
  national: string;
  /** "+973 3612 3456" (always LTR) */
  display: string;
  country: ContactCountry | null;
  /** true = mobile, false = landline, null = unknown country (cannot tell) */
  mobile: boolean | null;
  /** WhatsApp is offered unless the number is a known landline. */
  whatsapp: boolean;
};

const DIGIT_MAP: Record<string, string> = {
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
};

/** Characters people put inside a phone number; anything else (letters, extensions) makes the candidate invalid. */
const FILLER = /[\s ​-‏‪-‮⁦-⁩﻿().\-–—_]/g;

/** Several numbers in one field ("3612 3456 / 3998 7654", "… أو …") — each is tried in order. */
const SEPARATORS = /\s*(?:[/,;|\\\n،؛]|\s(?:او|أو|or)\s)\s*/i;

function toAsciiDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => DIGIT_MAP[digit] ?? digit);
}

function group(national: string): string {
  const n = national.length;
  if (n === 8) return `${national.slice(0, 4)} ${national.slice(4)}`;
  if (n === 9)
    return `${national.slice(0, 2)} ${national.slice(2, 5)} ${national.slice(5)}`;
  if (n === 10)
    return `${national.slice(0, 3)} ${national.slice(3, 6)} ${national.slice(6)}`;
  return national;
}

function build(
  country: ContactCountry | null,
  code: string,
  national: string,
): ContactPhone {
  const mobile = country ? country.mobile.test(national) : null;
  return {
    e164: `+${code}${national}`,
    international: `${code}${national}`,
    national,
    display: code ? `+${code} ${group(national)}` : `+${national}`,
    country,
    mobile,
    whatsapp: mobile !== false,
  };
}

/** Longest calling code first ("973" before "97…"), so prefixes never shadow each other. */
const byCodeLength = [...contactCountries].sort(
  (a, b) => b.code.length - a.code.length,
);

function fromInternational(digits: string): ContactPhone | null {
  for (const country of byCodeLength) {
    if (!digits.startsWith(country.code)) continue;
    let national = digits.slice(country.code.length);
    // "+44 07…" / "+973 0…": a trunk zero written after the country code.
    if (national.length === country.length + 1 && national.startsWith("0"))
      national = national.slice(1);
    return national.length === country.length && /^[1-9]/.test(national)
      ? build(country, country.code, national)
      : null;
  }
  // Unknown country: accept only a plausible E.164 length; mobile cannot be told.
  if (digits.length < 8 || digits.length > 15 || digits.startsWith("0"))
    return null;
  // The split between calling code and national number is unknown, so the number is shown ungrouped.
  return build(null, "", digits);
}

function parseOne(raw: string): ContactPhone | null {
  const compact = toAsciiDigits(raw.trim()).replace(FILLER, "");
  if (!compact) return null;
  let plus = false;
  let digits = compact;
  if (digits.startsWith("+")) {
    plus = true;
    digits = digits.slice(1);
  }
  if (!/^\d+$/.test(digits)) return null;
  if (plus) return fromInternational(digits);
  if (digits.startsWith("00")) return fromInternational(digits.slice(2));
  // Local Bahrain number (the default country of this deployment).
  if (digits.length === defaultCountry.length && /^[1-9]/.test(digits))
    return build(defaultCountry, defaultCountry.code, digits);
  // A known calling code typed without "+" ("97336123456", "966501234567").
  for (const country of byCodeLength)
    if (
      digits.startsWith(country.code) &&
      digits.length === country.code.length + country.length
    )
      return fromInternational(digits);
  // National formats with a trunk zero that are unambiguous here: Saudi 05XXXXXXXX, Egypt 01XXXXXXXXX.
  if (/^05\d{8}$/.test(digits))
    return fromInternational(`966${digits.slice(1)}`);
  if (/^01[0125]\d{8}$/.test(digits))
    return fromInternational(`20${digits.slice(1)}`);
  return null;
}

/** Normalise one stored phone value; returns null when it cannot be dialled with certainty. */
export function normalizeContactPhone(
  value: string | null | undefined,
): ContactPhone | null {
  if (!value) return null;
  for (const candidate of value.split(SEPARATORS)) {
    const phone = parseOne(candidate);
    if (phone) return phone;
  }
  return null;
}

/** The number to open in WhatsApp: a dedicated WhatsApp number when valid, else the phone if it is not a landline. */
export function resolveWhatsappPhone(
  phone: ContactPhone | null,
  whatsappNumber?: string | null,
): ContactPhone | null {
  const dedicated = normalizeContactPhone(whatsappNumber);
  if (dedicated?.whatsapp) return dedicated;
  return phone?.whatsapp ? phone : null;
}

export function supportWhatsappMessage(
  name: string,
  requestNumber: string,
): string {
  const greeting = name.trim()
    ? `السلام عليكم ${name.trim()}،`
    : "السلام عليكم،";
  return `${greeting}\nنتواصل معكم بخصوص طلب الدعم رقم ${requestNumber}.`;
}

export function whatsappHref(phone: ContactPhone, message?: string): string {
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${phone.international}${text}`;
}

export function telHref(phone: ContactPhone): string {
  return `tel:${phone.e164}`;
}
