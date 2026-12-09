"use client";
import { ErrorState } from "@/shared/components/ui";
export default function DonationsError({ reset }: { reset: () => void }) {
  return (
    <ErrorState
      title="تعذر تحميل التبرعات"
      description="أعد المحاولة لاحقاً."
      onRetry={reset}
    />
  );
}
