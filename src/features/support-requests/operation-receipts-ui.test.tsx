import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  BinqasimSupportProvider,
  TouristMeccaProvider,
} from "@/features/website/deployment-context";
import { SupportOperationReceiptPanel } from "./components/support-operation-receipt";
import { SupportManagementProvider } from "./support-management.context";
import { unavailableSupportManagement } from "./support-management.contracts";

const enabled = {
  ...unavailableSupportManagement,
  available: true,
  types: ["individual", "institutional"] as ("individual" | "institutional")[],
  operation_receipts: true,
};

describe.each([false, true])(
  "operation receipt with Bin Qasim=%s",
  (binqasim) => {
    it.each(["individual", "institutional"] as const)(
      "provides a distinct receipt form without changing %s workflow state",
      (kind) => {
        const html = renderToStaticMarkup(
          <BinqasimSupportProvider enabled={binqasim}>
            <SupportManagementProvider value={enabled}>
              <SupportOperationReceiptPanel
                kind={kind}
                id={12}
                email="synthetic@example.test"
                status="completed"
              />
            </SupportManagementProvider>
          </BinqasimSupportProvider>,
        );
        expect(html).toContain("إيصال العملية");
        expect(html).toContain('accept="application/pdf,image/jpeg,image/png"');
        expect(html).toContain('type="email"');
        expect(html).toContain('value="synthetic@example.test"');
        expect(html).toContain("حفظ الإيصال وإرساله");
        expect(html).toContain("لا يغيّر حالة الطلب");
        expect(html).not.toContain('name="status"');
      },
    );
    it("prevents a new upload for deleted requests", () => {
      const html = renderToStaticMarkup(
        <SupportManagementProvider value={enabled}>
          <SupportOperationReceiptPanel
            kind="individual"
            id={12}
            email={null}
            status="deleted"
          />
        </SupportManagementProvider>,
      );
      expect(html).toContain("استعد الطلب المحذوف");
      expect(html).not.toContain('type="file"');
    });
  },
);
it("exposes receipt capability for Tourist Mecca only when the backend supports it", () => {
  expect(
    renderToStaticMarkup(
      <TouristMeccaProvider enabled>
        <SupportManagementProvider value={enabled}>
          <SupportOperationReceiptPanel
            kind="individual"
            id={1}
            email={null}
            status="pending"
          />
        </SupportManagementProvider>
      </TouristMeccaProvider>,
    ),
  ).toContain("إيصال العملية");
  expect(
    renderToStaticMarkup(
      <TouristMeccaProvider enabled>
        <SupportOperationReceiptPanel
          kind="individual"
          id={1}
          email={null}
          status="pending"
        />
      </TouristMeccaProvider>,
    ),
  ).toBe("");
});

it("shows delivery is unavailable without presenting a send action", () => {
  const html = renderToStaticMarkup(
    <SupportManagementProvider value={{ ...enabled, admin_delivery: false }}>
      <SupportOperationReceiptPanel
        kind="individual"
        id={1}
        email="test@example.test"
        status="pending"
      />
    </SupportManagementProvider>,
  );
  expect(html).toContain("إرسال البريد غير مفعّل");
  expect(html).not.toContain("حفظ الإيصال وإرساله");
});
