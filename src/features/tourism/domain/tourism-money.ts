import { withDisplayDigits } from "@/shared/lib/arabic-format";
const tourismMoneyFormatter = new Intl.NumberFormat(withDisplayDigits("ar-SA"), {
  maximumFractionDigits: 2,
});

export function formatTourismMoney(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) ? `${tourismMoneyFormatter.format(amount)} ر.س` : "—";
}
