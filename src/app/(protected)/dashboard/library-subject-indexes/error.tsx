"use client";

import { ErrorState } from "@/shared/components/ui";

export default function SubjectIndexesError({ reset }: { reset: () => void }) {
  return (
    <ErrorState
      title="تعذر تحميل الفهارس الموضوعية"
      description="حدث خطأ غير متوقع أثناء تحميل الصفحة."
      onRetry={reset}
    />
  );
}
