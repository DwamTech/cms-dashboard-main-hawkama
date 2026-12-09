"use client";
import { useBinqasimSupportReports } from "@/features/website/deployment-context";
import { formatDonationMoney } from "@/features/donations/presentation/donations.format";
import styles from "./donation-money.module.css";
export function DonationMoney({
  minor,
  currency,
}: {
  minor: string | number;
  currency: string;
}) {
  const binqasim = useBinqasimSupportReports();
  const formatted = formatDonationMoney(minor, currency);
  if (!binqasim || currency !== "SAR") return <>{formatted}</>;
  const amount = formatted.slice(0, -4);
  return (
    <span
      className={styles.money}
      dir="ltr"
      aria-label={`${amount} ريال سعودي`}
    >
      <span>{amount}</span>
      <span className={styles.symbol} role="img" aria-label="ريال سعودي" />
    </span>
  );
}
