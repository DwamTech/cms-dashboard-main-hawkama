import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminSummary } from "@/features/auth/domain/auth.contracts";
import type { RequestActivity } from "@/features/request-activity/request-activity.contracts";
import { disabledDashboardModuleFlags } from "@/core/config/dashboard-module-flags";
import { getDashboardNavigation } from "@/shared/components/layout/dashboard-navigation";
import { AdminShell } from "@/shared/components/layout/admin-shell";
import { BinqasimSupportProvider } from "@/features/website/deployment-context";
import { DashboardLandingView } from "./dashboard-landing-view";
import { DashboardHomeRequests } from "./dashboard-home-requests";

const fixture = vi.hoisted(() => ({
  pathname: "/dashboard",
  categories: [] as string[],
  activity: {
    data: undefined as RequestActivity | undefined,
    loading: false,
    error: false,
    retry: () => {},
  },
  brand: {
    name: "AAL Organization",
    shortName: "AAL",
    logo: "/branding/aal.png",
    darkLogo: "/branding/aal.png",
    logoMark: "/branding/aal.png",
  },
}));
vi.mock("next/navigation", () => ({
  usePathname: () => fixture.pathname,
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) =>
    createElement("img", { src, alt }),
}));
vi.mock("@/design-system/theme/theme.config", () => ({
  themeConfig: { brand: fixture.brand, layout: { direction: "rtl" } },
}));
vi.mock("@/features/request-activity/request-activity.client", () => ({
  useRequestActivity: () => fixture.activity,
  RequestActivityProvider: ({
    categories,
    children,
  }: {
    categories: string[];
    children: React.ReactNode;
  }) => {
    fixture.categories = categories;
    return children;
  },
}));
vi.mock("@/features/support-requests/components/support-dashboard", () => ({
  SupportDashboard: () => <section>DETAILED_SUPPORT_REPORT</section>,
}));

const actor: AdminSummary = {
  id: "synthetic",
  name: "Manager",
  email: "manager@example.test",
  role: "admin",
  isActive: true,
  dashboardPermissions: [],
};
const activity: RequestActivity = {
  categories: {
    individual: {
      total: 20,
      new: 3,
      recent: [
        {
          id: 1,
          request_number: "SYNTHETIC-1",
          status: "pending",
          created_at: null,
        },
      ],
    },
    institutional: { total: 7, new: 1, recent: [] },
  },
  failed: [],
};

function render({
  binqasim = false,
  admin = actor,
  feedback = false,
  support = true,
} = {}) {
  const navigation = getDashboardNavigation(
    admin,
    { ...disabledDashboardModuleFlags, feedback },
    {},
    { individual: support, institutional: support },
  );
  return renderToStaticMarkup(
    <BinqasimSupportProvider enabled={binqasim}>
      <AdminShell admin={admin} navigation={navigation} onLogout={() => {}}>
        <DashboardLandingView
          afterQuick={
            <DashboardHomeRequests
              supportReportsAvailable={binqasim && admin.role === "admin"}
            />
          }
        />
      </AdminShell>
    </BinqasimSupportProvider>,
  );
}

beforeEach(() => {
  fixture.pathname = "/dashboard";
  fixture.categories = [];
  fixture.activity = {
    data: activity,
    loading: false,
    error: false,
    retry: () => {},
  };
  Object.assign(fixture.brand, {
    name: "AAL Organization",
    logo: "/branding/aal.png",
  });
});

describe("shared modern dashboard home", () => {
  it.each([false, true])(
    "uses the same welcome, compact tiles and activity layout (binqasim=%s)",
    (binqasim) => {
      Object.assign(
        fixture.brand,
        binqasim
          ? { name: "Binqasim Organization", logo: "/branding/binqasim.png" }
          : {},
      );
      const html = render({ binqasim });
      expect(html).toContain("أهلًا،");
      expect(html).toContain("الوصول السريع");
      expect(html).toContain("أحدث الطلبات");
      expect(html).toContain("آخر النشاطات");
      expect(html).toContain(fixture.brand.name);
      expect(html).toContain(`src="${fixture.brand.logo}"`);
      expect(fixture.categories).toEqual(["individual", "institutional"]);
      expect(html.includes("DETAILED_SUPPORT_REPORT")).toBe(binqasim);
      if (!binqasim) {
        expect(html).toContain("ملخص طلبات الدعم");
        expect(html).toContain("20");
        expect(html).toContain("SYNTHETIC-1");
        expect(html).not.toContain("وقف عبد الله بن قاسم");
        expect(html).not.toContain("توزيع المكتبة البكرية");
      }
    },
  );

  it("does not request or show queues hidden by the site's settings", () => {
    const html = render({ support: false });
    expect(fixture.categories).toEqual([]);
    expect(html).not.toContain("ملخص طلبات الدعم");
    expect(html).not.toContain("أحدث الطلبات");
    expect(html).not.toContain('aria-label="آخر النشاطات"');
    expect(html).toContain("الوصول السريع");
  });

  it("uses saved feedback enablement and admin permissions", () => {
    render({ support: false, feedback: true });
    expect(fixture.categories).toEqual(["complaint", "suggestion"]);
    const editor = {
      ...actor,
      role: "editor" as const,
      dashboardPermissions: ["dashboard.view"] as const,
    };
    const html = render({ admin: editor, feedback: true });
    expect(fixture.categories).toEqual([]);
    expect(html).not.toContain("أحدث الطلبات");
    expect(html).not.toContain('href="/dashboard/feedback"');
  });

  it("allows a delegated support manager without granting feedback access", () => {
    const html = render({
      admin: {
        ...actor,
        role: "reviewer",
        dashboardPermissions: ["dashboard.view", "support_requests.manage"],
      },
      feedback: true,
    });
    expect(fixture.categories).toEqual(["individual", "institutional"]);
    expect(html).toContain("ملخص طلبات الدعم");
    expect(html).not.toContain("DETAILED_SUPPORT_REPORT");
  });

  it("keeps missing or failed shared data unavailable rather than fabricating zeroes", () => {
    fixture.activity = {
      data: { categories: {}, failed: ["individual", "institutional"] },
      loading: false,
      error: false,
      retry: () => {},
    };
    const html = render();
    expect(html).toContain("البيانات غير متاحة حاليًا");
    expect(html).not.toContain("0 طلب جديد");
    expect(html).not.toContain("DETAILED_SUPPORT_REPORT");
  });

  it("keeps a loading state and omits support when only feedback is enabled", () => {
    fixture.activity = {
      data: undefined,
      loading: true,
      error: false,
      retry: () => {},
    };
    expect(render()).toContain("جارٍ تحميل البيانات…");
    const html = render({ feedback: true, support: false });
    expect(html).toContain("أحدث الطلبات");
    expect(html).not.toContain("ملخص طلبات الدعم");
  });

  it("shows the same activity rail and counts on every other page, not only the home", () => {
    fixture.pathname = "/dashboard/articles";
    const html = render();
    expect(fixture.categories).toEqual(["individual", "institutional"]);
    expect(html).toContain('aria-label="آخر النشاطات"');
    expect(html).toContain("طلبات جديدة");
  });
});
