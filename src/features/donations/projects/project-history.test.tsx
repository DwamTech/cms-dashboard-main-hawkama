import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));
import { projectDetailSchema } from "./projects.contracts";
import { ProjectDetailView } from "./projects-detail";

const base = {
  id: 1,
  uuid: "history-1",
  reference: "HISTORY-1",
  title: "سجل الحملة",
  status: "closed",
  currency: "EGP",
  country_code: "EG",
  category: { id: null, name: null, slug: null },
  target_amount_minor: 10000,
  collected_amount_minor: 4000,
  remaining_amount_minor: 6000,
  progress_percent: 40,
  acceptance_starts_at: "2026-10-01T00:00:00Z",
  acceptance_ends_at: "2026-10-25T12:00:00Z",
  short_description: null,
  description: null,
  beneficiary_count: null,
  financial_status: "collecting",
  cover_image: null,
  gallery_images: [],
  videos: [],
  accepts_donations: false,
};
describe("Historical campaign Dashboard presentation", () => {
  it.each([
    ["funded", "اكتمل التمويل"],
    ["expired", "انتهت فترة التبرعات"],
    ["closed", "مغلق للتبرعات"],
  ])(
    "retains the backend %s classification without changing lifecycle or finances",
    (state, label) => {
      const project = projectDetailSchema.parse({
        ...base,
        public_state: state,
      });
      const html = renderToStaticMarkup(
        <ProjectDetailView initial={project} canManage={false} media={[]} />,
      );
      expect(html).toContain(label);
      expect(html).toContain("غير متاح");
      expect(html).toContain("HISTORY-1");
      expect(html).not.toContain("تم تنفيذ المشروع");
      expect(project.status).toBe("closed");
      expect(project.collected_amount_minor).toBe("4000");
      expect(project.progress_percent).toBe(40);
    },
  );
  it("does not infer a closure reason from a missing additive field", () => {
    const project = projectDetailSchema.parse(base);
    expect(project.public_state).toBeUndefined();
    expect(project.accepts_donations).toBe(false);
  });
});
