import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SupportContactActions } from "@/features/support-requests/components/support-contact-actions";
import {
  normalizeContactPhone,
  resolveWhatsappPhone,
  whatsappHref,
} from "@/features/support-requests/support-contact";
import { institutionalSupportRequestSummarySchema } from "@/features/support-requests/support-requests.contracts";

describe("independent combined contact contracts", () => {
  it("retains the institutional dedicated WhatsApp number across list parsing", () => {
    const parsed = institutionalSupportRequestSummarySchema.parse({
      id: 1,
      request_number: "0001",
      institution_name: "Synthetic",
      phone_number: "+97336123456",
      whatsapp_number: "+97339987654",
      email: null,
      city: "Synthetic",
      project_name: "Synthetic",
      amount_requested: 100,
      status: "pending",
      created_at: null,
      updated_at: null,
    });
    expect(parsed).toHaveProperty("whatsapp_number", "+97339987654");
  });
  it.each([null, "not-a-number"])(
    "valid dedicated WhatsApp remains usable when primary phone is %s",
    (phone) => {
      const dedicated = "+97339987654";
      expect(
        resolveWhatsappPhone(normalizeContactPhone(phone), dedicated)?.e164,
      ).toBe(dedicated);
      const html = renderToStaticMarkup(
        <SupportContactActions
          phone={phone}
          whatsappNumber={dedicated}
          name="Synthetic"
          requestNumber="0001"
        />,
      );
      expect(html).toContain('href="https://wa.me/97339987654?text=');
      expect(html).not.toContain('href="tel:');
    },
  );
  it("keeps message delimiters out of the destination and escapes markup", () => {
    const phone = normalizeContactPhone("٣٦١٢٣٤٥٦")!;
    const href = whatsappHref(phone, "&phone=000<script>alert(1)</script>");
    const u = new URL(href);
    expect(u.origin).toBe("https://wa.me");
    expect(u.pathname).toBe("/97336123456");
    expect([...u.searchParams.keys()]).toEqual(["text"]);
    const html = renderToStaticMarkup(
      <SupportContactActions
        phone="+97336123456"
        name={"<script>alert(1)</script>"}
        requestNumber={"1&phone=2"}
      />,
    );
    expect(html).not.toContain("<script>");
    expect(html).toContain("noopener noreferrer");
  });
  it.each([
    "javascript:alert(1)",
    "+97336<script>123456",
    "tel:+97336123456",
    "+97336123456x12",
    "+97336123456?x=1",
  ])("rejects executable or annotated phone %s", (raw) =>
    expect(normalizeContactPhone(raw)).toBeNull(),
  );
});
