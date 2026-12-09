import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { hasDashboardPermission } from "@/core/authorization/dashboard-access";
import {
  configuredProjectCurrency,
  projectFormCategories,
} from "@/features/donations/projects/projects.server";
import { ProjectForm } from "@/features/donations/projects/projects-form";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";
export const metadata = { title: "إضافة مشروع تبرعات" };
export default async function NewProjectPage() {
  const actor = await requireDashboardPermission("donations.projects.manage");
  const catalog = await projectFormCategories(actor);
  return (
    <PageContainer
      header={<HeroSection eyebrow="التبرعات" title="إضافة مشروع تبرعات" />}
    >
      <ProjectForm
        currency={configuredProjectCurrency}
        catalog={catalog}
        canView={hasDashboardPermission(actor, "donations.projects.view")}
      />
    </PageContainer>
  );
}
