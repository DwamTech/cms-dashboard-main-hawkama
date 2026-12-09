import {
  readProjectMedia,
  mediaBackendOrigin,
} from "@/features/donations/project-media/media.server";
import { ProjectMediaView } from "@/features/donations/project-media/media-ui";
import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection, ErrorState } from "@/shared/components/ui";
export const metadata = { title: "وسائط مشروع التبرعات" };
export default async function ProjectMediaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const data = await readProjectMedia((await params).id);
  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow="التبرعات"
          title={
            data.initial
              ? `وسائط المشروع: ${data.initial.title}`
              : "وسائط المشروع"
          }
        />
      }
    >
      {data.initial ? (
        <ProjectMediaView
          initial={data.initial}
          choices={data.choices}
          canManage={data.canManage}
          canSelect={data.canSelect}
          catalogAvailable={data.catalogAvailable}
          backendOrigin={mediaBackendOrigin}
        />
      ) : (
        <ErrorState
          title="تعذر تحميل وسائط المشروع"
          description="الخدمة غير متاحة حالياً."
        />
      )}
    </PageContainer>
  );
}
