import Link from "next/link";

import { EmptyState } from "@/shared/components/ui";

export default function SubjectIndexNotFound() {
  return (
    <EmptyState
      title="الفهرس أو العنصر غير موجود"
      description="قد يكون قد حُذف أو لا تملك صلاحية عرضه."
      action={
        <Link
          href="/dashboard/library-subject-indexes"
          className="ui-button ui-button--primary ui-focus"
        >
          العودة إلى الفهارس
        </Link>
      }
    />
  );
}
