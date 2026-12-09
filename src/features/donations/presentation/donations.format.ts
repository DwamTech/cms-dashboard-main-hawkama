import { withDisplayDigits } from "@/shared/lib/arabic-format";
import { minorUnitsSchema } from "../domain/donations.contracts";

export function formatDonationMoney(
  minor: string | number,
  currency: string,
): string {
  const amount = BigInt(minorUnitsSchema.parse(minor));
  // Mirror DonationProjectService::minor, including its two-digit fallback.
  const precision =
    ({ JPY: 0, KWD: 3, BHD: 3 } as Record<string, number>)[currency] ?? 2;
  const scale = BigInt(10) ** BigInt(precision);
  const whole = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(amount / scale);
  const fraction = precision
    ? `.${String(amount % scale).padStart(precision, "0")}`
    : "";
  return `${whole}${fraction} ${currency}`;
}

export function formatAcceptanceDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(withDisplayDigits("ar-EG"), {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Cairo",
      }).format(date);
}
