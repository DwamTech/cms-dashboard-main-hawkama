import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import { CategoryForm } from "@/features/donations/categories/categories-ui";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";
export const metadata = { title: "إضافة تصنيف تبرعات" };
export default async function NewCategoryPage() {
  const actor = await requireDashboardPermission("donations.categories.manage");
  return (
    <PageContainer
      header={<HeroSection eyebrow="التبرعات" title="إضافة تصنيف تبرعات" />}
    >
      <CategoryForm
        canView={hasDashboardPermission(actor, "donations.categories.view")}
      />
    </PageContainer>
  );
}
