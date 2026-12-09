"use client";
import { Button, ErrorState } from "@/shared/components/ui";
export default function RecordsError({ reset }: { reset: () => void }) {
  return (
    <>
      <ErrorState
        title="تعذر تحميل سجلات التبرعات"
        description="السجلات غير متاحة حالياً."
      />
      <Button onClick={reset}>إعادة المحاولة</Button>
    </>
  );
}
