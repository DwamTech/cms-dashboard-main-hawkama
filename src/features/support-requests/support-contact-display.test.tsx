import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { BinqasimSupportProvider } from "@/features/website/deployment-context";
import { SupportContactActions } from "./components/support-contact-actions";
import { normalizeContactPhone } from "./support-contact";

afterEach(() => vi.unstubAllEnvs());

describe.each([true, false])(
  "invalid phone presentation with Bin Qasim=%s",
  (binqasim) => {
    it.each([
      ["٠٥٠١٢٣", "050123"],
      ["۰۵۰۱۲۳", "050123"],
      ["  ٠٥٠١٢٣  ", "050123"],
      ["not-a-number", "not-a-number"],
      ["050123", "050123"],
      ["", "لا يوجد رقم"],
      ["   ", "لا يوجد رقم"],
      [null, "لا يوجد رقم"],
    ] as const)("formats only the visual fallback for %s", (phone, latin) => {
      vi.stubEnv("NEXT_PUBLIC_BINQASIM_ENGLISH_DIGITS", String(binqasim));
      const props = {
        phone,
        whatsappNumber: "+966501234567",
        name: "Synthetic",
        requestNumber: "8800000001",
      };
      const before = JSON.stringify(props);
      expect(normalizeContactPhone(phone)).toBeNull();
      const html = renderToStaticMarkup(
        <BinqasimSupportProvider enabled={binqasim}>
          <SupportContactActions {...props} />
        </BinqasimSupportProvider>,
      );
      // English digits everywhere in the dashboard, whatever the deployment.
      const expected = latin;
      expect(html).toContain(`<span dir="ltr">${expected}</span>`);
      expect(html).not.toContain('href="tel:');
      expect(html).not.toContain('title="نسخ الرقم"');
      expect(html).toContain('href="https://wa.me/966501234567?text=');
      expect(html).toContain('rel="noopener noreferrer"');
      expect(JSON.stringify(props)).toBe(before);
      expect(normalizeContactPhone(phone)).toBeNull();
    });

    it("keeps valid call identity and a different dedicated WhatsApp destination", () => {
      vi.stubEnv("NEXT_PUBLIC_BINQASIM_ENGLISH_DIGITS", String(binqasim));
      const html = renderToStaticMarkup(
        <BinqasimSupportProvider enabled={binqasim}>
          <SupportContactActions
            phone="+97336123456"
            whatsappNumber="+966501234567"
            name="Synthetic"
            requestNumber="8800000001"
          />
        </BinqasimSupportProvider>,
      );
      expect(html).toContain('href="tel:+97336123456"');
      expect(html).toContain('href="https://wa.me/966501234567?text=');
      expect(html).toContain('title="نسخ الرقم"');
    });
  },
);
