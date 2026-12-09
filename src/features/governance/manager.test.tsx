import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));
import { GovernanceManager } from "./manager";
import { TouristMeccaProvider } from "@/features/website/deployment-context";

describe("governance editor entry points", () => {
  it("offers page creation and hides legacy document management", () => {
    const markup = renderToStaticMarkup(<GovernanceManager />);
    expect(markup).toContain('href="/dashboard/governance/pages/new"');
    expect(markup).not.toContain('href="/dashboard/governance/documents"');
  });
  it("opens a blank editor with all four content options and a publication control", () => {
    const markup = renderToStaticMarkup(<GovernanceManager id="new" />);
    for (const label of [
      "عنوان الصفحة",
      "مقالة",
      "فيديو",
      "صورة",
      "كتاب أو وثيقة",
      "نشر الصفحة في الموقع",
      "حفظ الصفحة",
      "يُنشأ تلقائيًا من عنوان الصفحة ويمكنك تعديله.",
      "يمكن حفظ الصفحة بدون عناصر محتوى.",
    ]) {
      expect(markup).toContain(label);
    }
    expect(markup).not.toContain("جاري التحميل");
    expect(markup).toContain('type="checkbox"');
    expect(markup).toContain('checked=""');
  });

  it("offers automatic creation with an English slug for Tourist Mecca", () => {
    const markup = renderToStaticMarkup(
      <TouristMeccaProvider enabled>
        <GovernanceManager id="new" />
      </TouristMeccaProvider>,
    );
    expect(markup).toContain("يُنشأ تلقائيًا بحروف إنجليزية ويمكنك تعديله.");
    expect(markup).toContain("يمكن حفظ الصفحة بدون عناصر محتوى.");
  });
});
