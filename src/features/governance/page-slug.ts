const arabicToLatin: Readonly<Record<string, string>> = {
  ا: "a", ب: "b", ت: "t", ث: "th", ج: "j", ح: "h", خ: "kh",
  د: "d", ذ: "dh", ر: "r", ز: "z", س: "s", ش: "sh", ص: "s",
  ض: "d", ط: "t", ظ: "z", ع: "a", غ: "gh", ف: "f", ق: "q",
  ك: "k", ل: "l", م: "m", ن: "n", ه: "h", و: "w", ي: "y",
  ة: "h", ى: "a", ء: "a", ـ: "",
};
const arabicDigits = "٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹";

export function slugFromPageTitle(title: string, asciiOnly = false): string {
  const slug = title
    .normalize(asciiOnly ? "NFKD" : "NFKC")
    .toLowerCase()
    .replace(/\p{M}+/gu, "");

  const letters = asciiOnly
    ? slug
        .replace(/[\u0621-\u064A]/g, (letter) => arabicToLatin[letter] ?? letter)
        .replace(/[٠-٩۰-۹]/g, (digit) => String(arabicDigits.indexOf(digit) % 10))
    : slug;
  const separated = letters
    .replace(asciiOnly ? /[^a-z0-9]+/g : /[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+/, "");

  return Array.from(separated).slice(0, 180).join("").replace(/-+$/, "");
}
