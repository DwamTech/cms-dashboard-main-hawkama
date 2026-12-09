import type { Metadata } from "next";
import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { categoryQuery } from "@/features/donations/categories/categories.contracts";
import {
  readCategories,
  categoryReadRedirect,
} from "@/features/donations/categories/categories.server";
import { CategoryList } from "@/features/donations/categories/categories-ui";
import { PageContainer } from "@/shared/components/layout/page-container";
import { ErrorState, HeroSection } from "@/shared/components/ui";
export const metadata: Metadata = { title: "تصنيفات مشاريع التبرعات" };
export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { actor, result } = await readCategories(
    categoryQuery(await searchParams),
  );
  categoryReadRedirect(result);
  return (
    <PageContainer
      header={
        <HeroSection eyebrow="التبرعات" title="تصنيفات مشاريع التبرعات" />
      }
    >
      {result.success ? (
        <CategoryList
          paginator={result.data}
          canManage={hasDashboardPermission(
            actor,
            "donations.categories.manage",
          )}
        />
      ) : (
        <ErrorState
          title="تعذر تحميل التصنيفات"
          description="الخدمة غير متاحة حالياً. أعد المحاولة لاحقاً."
        />
      )}
    </PageContainer>
  );
}
