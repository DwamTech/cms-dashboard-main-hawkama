import type { Metadata } from "next";

import { dashboardCopy } from "@/core/config/dashboard-copy";
import { getScientificLibraryOptions } from "@/features/scientific-library/application/scientific-library.service";
import {
  resolveScientificLibraryOptions,
  scientificLibraryKindFromQuery,
} from "@/features/scientific-library/domain/scientific-library.contracts";
import { ScientificLibraryForm } from "@/features/scientific-library/presentation/scientific-library-form";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";

export const metadata: Metadata = { title: "إضافة مصنَّف علمي" };

export default async function NewScientificLibraryItemPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardPermission("books.manage");
  const [optionsResult, rawSearchParams] = await Promise.all([
    getScientificLibraryOptions(),
    searchParams,
  ]);
  const kind = scientificLibraryKindFromQuery(rawSearchParams.kind);
  const contentTypePreset =
    kind === "article"
      ? dashboardCopy.modules.library.articleContentType
      : kind === "book"
        ? dashboardCopy.modules.library.bookContentType
        : undefined;
  const itemLabel = kind === "article" ? "مقالة" : "كتاب";

  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow={dashboardCopy.modules.library.navigation}
          title={`إضافة ${itemLabel}`}
          description={`أدخل بيانات ${itemLabel} العلمية وارفع الملف والغلاف وحدد توقيت ظهوره للقراء.`}
        />
      }
    >
      <ScientificLibraryForm
        options={
          optionsResult.success
            ? optionsResult.data
            : resolveScientificLibraryOptions()
        }
        {...(contentTypePreset ? { contentTypePreset } : {})}
        {...(!optionsResult.success
          ? {
              optionsWarning:
                "تعذر تحديث القوائم من الخادم؛ يمكنك المتابعة بالقيم الافتراضية الآمنة.",
            }
          : {})}
      />
    </PageContainer>
  );
}
