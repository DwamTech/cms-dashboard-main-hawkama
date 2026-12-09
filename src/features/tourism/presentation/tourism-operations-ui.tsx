import type { ReactNode } from "react";
import { getTourismStatusLabel } from "../domain/tourism.foundation";
import styles from "./tourism-admin.module.css";

export function TourismStatusBadge({ value }: { value: string }) {
  const tone = ["active", "approved", "confirmed", "published", "available", "accepted"].includes(value) ? "success" : ["rejected", "inactive", "closed", "archived"].includes(value) ? "danger" : ["pending", "pending_approval", "awaiting_guides", "scheduling", "proposed"].includes(value) ? "pending" : "neutral";
  return <span className={styles.badge} data-tone={tone}>{getTourismStatusLabel(value)}</span>;
}

export function TourismStat({ label, value }: { label: string; value: ReactNode }) {
  return <div className={styles.stat}><small>{label}</small><strong>{value}</strong></div>;
}

export function TourismWorkflow({ steps, title = "سير العمل" }: { steps: { label: string; state: string }[]; title?: string }) {
  return <section className={styles.card} aria-label={title}><h2>{title}</h2><ol className={styles.workflow}>{steps.map((step, index) => <li key={step.label} data-state={step.state}><span>{index + 1}</span>{step.label}</li>)}</ol></section>;
}
