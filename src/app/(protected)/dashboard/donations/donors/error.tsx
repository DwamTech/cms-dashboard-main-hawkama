"use client";
import { Button, ErrorState } from "@/shared/components/ui";
export default function DonorsError({ reset }: { reset: () => void }) {
  return (
    <>
      <ErrorState
        title="تعذر تحميل البيانات"
        description="بيانات المتبرعين غير متاحة حالياً."
      />
      <Button onClick={reset}>إعادة المحاولة</Button>
    </>
  );
}
