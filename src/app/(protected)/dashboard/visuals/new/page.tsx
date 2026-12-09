import type { Metadata } from "next";
import Link from "next/link";
import { getVisualSections } from "@/features/visuals/application/visuals.service";
import { VisualForm } from "@/features/visuals/presentation/components/visual-form";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { Alert, HeroSection } from "@/shared/components/ui";
import { dashboardCopy } from "@/core/config/dashboard-copy";
export const metadata: Metadata = {
  title: dashboardCopy.modules.visuals.pages.create,
};
import { PageContainer } from "@/shared/components/layout/page-container";

export default async function NewVisualPage() {
  await requireDashboardPermission("visuals.manage");
  const sections = await getVisualSections();
  return (
    <PageContainer
      header={
        <HeroSection
          title={dashboardCopy.modules.visuals.pages.create}
          description="ارفع صورة أو فيديو من جهازك، أو أضف رابطًا خارجيًا."
          actions={
            <Link
              className="ui-button ui-button--secondary ui-focus"
              href="/dashboard/visuals"
            >
              العودة إلى المرئيات
            </Link>
          }
        />
      }
    >
      {!sections.success && (
        <Alert variant="error" title="تعذّر تحميل الأقسام">
          يمكن حفظ المرئية بدون قسم أو إعادة المحاولة لاحقًا.
        </Alert>
      )}
      <VisualForm
        sections={sections.success ? sections.data : []}
      />
    </PageContainer>
  );
}
