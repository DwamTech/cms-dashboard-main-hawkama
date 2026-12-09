import { EmptyState } from "@/shared/components/ui";
export default function RecordNotFound() {
  return (
    <EmptyState
      title="سجل التبرع غير موجود"
      description="تعذر العثور على السجل المطلوب."
    />
  );
}
