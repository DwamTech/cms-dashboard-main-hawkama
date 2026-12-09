import Link from "next/link";
import { EmptyState } from "@/shared/components/ui";
export default function CategoryNotFound() {
  return (
    <EmptyState
      title="التصنيف غير موجود"
      action={
        <Link href="/dashboard/donations/categories">العودة إلى التصنيفات</Link>
      }
    />
  );
}
