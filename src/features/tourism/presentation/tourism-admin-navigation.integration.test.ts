import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("Tourism admin review context", () => {
  const tourismView = read("src/features/tourism/presentation/tourism-admin-view.tsx");
  const commissionView = tourismView.slice(tourismView.indexOf("export function TourismCommissionsView"));
  const applicationView = read("src/features/join-applications/components/join-application-detail-view.tsx");

  it.each(["approve", "reject"])("keeps a successful commission %s in Tourism and exposes its related tour", (action) => {
    expect(commissionView).toContain("setItems((current) => current?.map");
    expect(commissionView).toContain(`action === "${action}"`);
    expect(commissionView).toContain("role=\"status\"");
    expect(commissionView).toContain("/dashboard/tourism/tours/${success.tourId}");
    expect(commissionView).not.toMatch(/router\.(push|replace)|location\.(assign|replace)/);
  });

  it("keeps commission failures on the current page without setting success", () => {
    const failure = commissionView.slice(commissionView.indexOf("} catch (value)", commissionView.indexOf("async function confirmAction")), commissionView.indexOf("} finally", commissionView.indexOf("async function confirmAction")));
    expect(failure).toContain("setError");
    expect(failure).not.toContain("setSuccess");
    expect(failure).not.toMatch(/router\.(push|replace)|location\.(assign|replace)/);
  });

  it("keeps guide application status updates on detail and provides a return to the guide applications list", () => {
    expect(applicationView).toContain('type === "guides" && <Link');
    expect(applicationView).toContain('href="/dashboard/applications/guides"');
    expect(applicationView).toContain("setItem(updated)");
    expect(applicationView).toContain("setStatus(updated.status)");
    expect(applicationView).toContain('setNotice("تم تحديث حالة الطلب.")');
    expect(applicationView).not.toMatch(/router\.(push|replace)|location\.(assign|replace)/);
  });

  it("leaves guide application failures in place and does not claim success", () => {
    const failure = applicationView.slice(applicationView.indexOf("} catch (reason)", applicationView.indexOf("async function saveStatus")), applicationView.indexOf("} finally", applicationView.indexOf("async function saveStatus")));
    expect(failure).toContain("setError");
    expect(failure).not.toContain("setNotice");
    expect(failure).not.toMatch(/router\.(push|replace)|location\.(assign|replace)/);
  });
});
