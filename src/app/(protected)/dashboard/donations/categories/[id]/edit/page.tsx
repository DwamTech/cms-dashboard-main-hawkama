import {
  readCategoryForEdit,
  categoryReadRedirect,
} from "@/features/donations/categories/categories.server";
import { CategoryForm } from "@/features/donations/categories/categories-ui";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection, ErrorState } from "@/shared/components/ui";
export const metadata = { title: "تعديل تصنيف تبرعات" };
export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const result = await readCategoryForEdit((await params).id);
  categoryReadRedirect(result);
  return (
    <PageContainer
      header={<HeroSection eyebrow="التبرعات" title="تعديل تصنيف تبرعات" />}
    >
      {result.success ? (
        <CategoryForm initial={result.data} canView />
      ) : (
        <ErrorState
          title="تعذر تحميل التصنيف"
          description="الخدمة غير متاحة حالياً. أعد المحاولة لاحقاً."
        />
      )}
    </PageContainer>
  );
}
