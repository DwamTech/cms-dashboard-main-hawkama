import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TouristMeccaProvider } from "@/features/website/deployment-context";
import {
  AdminCreateRequestLink,
  AdminSupportCreate,
} from "./components/admin-support-create";
import { SupportManagementProvider } from "./support-management.context";
import { unavailableSupportManagement } from "./support-management.contracts";

describe("administrative support creation capability", () => {
  it("uses the backend capability rather than the site identity", () => {
    const value = {
      ...unavailableSupportManagement,
      available: true,
      types: ["individual"] as ("individual" | "institutional")[],
      admin_creation: true,
    };
    const html = renderToStaticMarkup(
      <TouristMeccaProvider enabled>
        <SupportManagementProvider value={value}>
          <AdminCreateRequestLink kind="individual" />
          <AdminCreateRequestLink kind="institutional" />
        </SupportManagementProvider>
      </TouristMeccaProvider>,
    );
    expect(html).toContain("/dashboard/support-requests/individual/new");
    expect(html).not.toContain("/dashboard/support-requests/institutional/new");
  });

  it("fails closed when the backend capability is unavailable", () => {
    const html = renderToStaticMarkup(
      <SupportManagementProvider value={unavailableSupportManagement}>
        <AdminCreateRequestLink kind="individual" />
        <AdminSupportCreate kind="individual" />
      </SupportManagementProvider>,
    );
    expect(html).not.toContain("/dashboard/support-requests/individual/new");
    expect(html).toContain("غير متاح");
  });
});
