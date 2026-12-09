import Link from "next/link";
import { EmptyState } from "@/shared/components/ui";
export default function ProjectNotFound() {
  return (
    <EmptyState
      title="المشروع غير موجود"
      action={
        <Link href="/dashboard/donations/projects">العودة إلى المشاريع</Link>
      }
    />
  );
}
