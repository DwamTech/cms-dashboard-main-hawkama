import { EmptyState } from "@/shared/components/ui";
export default function DonorNotFound() {
  return (
    <EmptyState
      title="سجل المتبرع غير موجود"
      description="تعذر العثور على سجل المتبرع المطلوب."
    />
  );
}
