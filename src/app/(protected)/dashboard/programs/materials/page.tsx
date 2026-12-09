import { requireSectionPages } from "@/features/governance/dynamic.server";
import type { Metadata } from "next";
import { ProgramSliderManager } from "@/features/program-slider/manager";
import { requireDashboardPermission } from "@/server/dal/app-auth-guards";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";

export const metadata: Metadata = { title: "إدارة البرامج والأنشطة" };

export default async function Page() {
  await requireSectionPages("programs");
  await requireDashboardPermission("books.manage");
  return (
    <PageContainer
      header={
        <HeroSection
          title="إدارة صور البرامج والأنشطة"
          description="إدارة الصور المنشورة في سلايدر جولات سياحية بالصفحة الرئيسية."
        />
      }
    >
      <ProgramSliderManager />
    </PageContainer>
  );
}
