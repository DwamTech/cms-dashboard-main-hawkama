import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SupportContactActions } from "./components/support-contact-actions";
import {
  SupportInsights,
  resolveSupportStats,
  type SupportStats,
} from "./components/support-insights";
import {
  normalizeContactPhone,
  resolveWhatsappPhone,
  supportWhatsappMessage,
  telHref,
  whatsappHref,
} from "./support-contact";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

const stats = (total: number): SupportStats => ({
  individual: {
    total,
    by_status: { pending: total, deleted: 1 },
    undated: 0,
    trend: [{ date: "2026-10", count: total }],
  },
  institutional: { total: 0, by_status: {}, undated: 0, trend: [] },
  interval: "month",
  timezone: "Etc/GMT-3",
});

describe("V5-UX-07: a failed statistics refresh never shows the previous filter's numbers", () => {
  it("renders an error and no KPI numbers when the current request failed (reproduces the Codex render test)", () => {
    const html = renderToStaticMarkup(
      <SupportInsights
        kind="individual"
        stats={{
          data: stats(4321),
          error: "تعذر تحميل إحصائيات الدعم.",
          loading: false,
          stale: false,
        }}
      />,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain("تعذر تحميل إحصائيات الدعم.");
    expect(html).not.toContain("٤٬٣٢١");
    expect(html).not.toContain("4,321");
    expect(html).not.toContain("اتجاه الطلبات");
  });
  it("drops data on a failed current key, keeps it only flagged while a new key loads", () => {
    const old = { data: stats(9), key: "search=a#0#0", error: "" };
    expect(resolveSupportStats(old, "search=a#0#0")).toEqual({
      data: old.data,
      error: "",
      loading: false,
      stale: false,
    });
    const loading = resolveSupportStats(old, "search=b#0#0");
    expect(loading).toMatchObject({ loading: true, stale: true, error: "" });
    const failed = resolveSupportStats(
      { ...old, key: "search=b#0#0", error: "x" },
      "search=b#0#0",
    );
    expect(failed).toEqual({ error: "x", loading: false, stale: false });
    expect(failed.data).toBeUndefined();
    expect(resolveSupportStats({ error: "" }, "k")).toEqual({
      error: "",
      loading: true,
      stale: false,
    });
  });
  it("marks stale numbers visibly while loading", () => {
    const html = renderToStaticMarkup(
      <SupportInsights
        kind="individual"
        stats={{ data: stats(7), error: "", loading: true, stale: true }}
      />,
    );
    expect(html).toContain("جارٍ تحديث الإحصاءات للفلاتر الحالية");
    expect(html).toContain('aria-busy="true"');
  });
  it("both list pages feed the status tabs only from fresh statistics", () => {
    for (const path of [
      "./components/support-requests-list.tsx",
      "./components/institutional-support-requests-list.tsx",
    ]) {
      const source = read(path);
      expect(source).toContain(
        "const freshStats = stats.data && !stats.stale ? stats.data : undefined;",
      );
      expect(source).not.toMatch(/total: stats\.data\./);
    }
  });
});

describe("contact phone normalisation", () => {
  const cases: Array<[string, string | null, boolean | null]> = [
    ["+97336123456", "+97336123456", true],
    ["+973 3612 3456", "+97336123456", true],
    ["0097336123456", "+97336123456", true],
    ["97336123456", "+97336123456", true],
    ["36123456", "+97336123456", true],
    ["٣٦١٢٣٤٥٦", "+97336123456", true],
    ["۳۶۱۲-۳۴۵۶", "+97336123456", true],
    ["(+973) 3612-3456", "+97336123456", true],
    ["‎+973 3612 3456‏", "+97336123456", true],
    ["66123456", "+97366123456", true],
    ["17123456", "+97317123456", false],
    ["+973 1712 3456", "+97317123456", false],
    ["0501234567", "+966501234567", true],
    ["+966 50 123 4567", "+966501234567", true],
    ["966501234567", "+966501234567", true],
    ["01012345678", "+201012345678", true],
    ["+20 10 1234 5678", "+201012345678", true],
    ["+971501234567", "+971501234567", true],
    ["+96599123456", "+96599123456", true],
    ["+974 5512 3456", "+97455123456", true],
    ["+968 9123 4567", "+96891234567", true],
    ["+91 98765 43210", "+919876543210", true],
    ["+44 07700 900123", "+447700900123", true],
    ["+1 202 555 0143", "+12025550143", null],
    ["3612 3456 / 3998 7654", "+97336123456", true],
    ["abc / 39987654", "+97339987654", true],
    ["3612345", null, null],
    ["361234567", null, null],
    ["+97336123", null, null],
    ["+973 0 3612 3456", "+97336123456", true],
    ["ext 36123456", null, null],
    ["", null, null],
    ["   ", null, null],
    ["+", null, null],
    ["00000000", null, null],
  ];
  it.each(cases)("%j → %j (mobile %j)", (input, e164, mobile) => {
    const phone = normalizeContactPhone(input);
    if (e164 === null) {
      expect(phone).toBeNull();
      return;
    }
    expect(phone?.e164).toBe(e164);
    expect(phone?.mobile).toBe(mobile);
    expect(phone?.whatsapp).toBe(mobile !== false);
    expect(phone?.international).toBe(e164.slice(1));
  });
  it("formats numbers for display", () => {
    expect(normalizeContactPhone("36123456")?.display).toBe("+973 3612 3456");
    expect(normalizeContactPhone("0501234567")?.display).toBe(
      "+966 50 123 4567",
    );
    expect(normalizeContactPhone("+12025550143")?.display).toBe("+12025550143");
  });
  it("prefers a valid dedicated WhatsApp number and never offers a landline", () => {
    const landline = normalizeContactPhone("17123456");
    expect(resolveWhatsappPhone(landline)).toBeNull();
    expect(resolveWhatsappPhone(landline, "39987654")?.e164).toBe(
      "+97339987654",
    );
    const mobile = normalizeContactPhone("36123456");
    expect(resolveWhatsappPhone(mobile, "not a number")?.e164).toBe(
      "+97336123456",
    );
    expect(resolveWhatsappPhone(mobile, "17000000")?.e164).toBe("+97336123456");
    expect(resolveWhatsappPhone(null, null)).toBeNull();
  });
  it("builds tel: and wa.me links with an encoded, polite message", () => {
    const phone = normalizeContactPhone("+97336123456")!;
    expect(telHref(phone)).toBe("tel:+97336123456");
    const message = supportWhatsappMessage("أحمد علي", "0012345678");
    expect(message).toBe(
      "السلام عليكم أحمد علي،\nنتواصل معكم بخصوص طلب الدعم رقم 0012345678.",
    );
    const href = whatsappHref(phone, message);
    expect(href.startsWith("https://wa.me/97336123456?text=")).toBe(true);
    expect(decodeURIComponent(href.split("?text=")[1]!)).toBe(message);
    expect(whatsappHref(phone)).toBe("https://wa.me/97336123456");
  });
});

describe("contact actions", () => {
  it("renders call, WhatsApp (new tab, noopener) and copy for a mobile number", () => {
    const html = renderToStaticMarkup(
      <SupportContactActions
        phone="+97336123456"
        name="أحمد"
        requestNumber="0012345678"
      />,
    );
    expect(html).toContain('href="tel:+97336123456"');
    expect(html).toContain('href="https://wa.me/97336123456?text=');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("+973 3612 3456");
    expect(html).toContain('aria-label="نسخ الرقم +973 3612 3456"');
    expect(html).toContain('role="group"');
    expect(html).toContain("(تفتح في نافذة جديدة)");
    expect(html).toContain('aria-live="polite"');
  });
  it("offers no WhatsApp link for a landline and labels it", () => {
    const html = renderToStaticMarkup(
      <SupportContactActions phone="17123456" name="مؤسسة" requestNumber="1" />,
    );
    expect(html).toContain('href="tel:+97317123456"');
    expect(html).not.toContain("wa.me");
    expect(html).toContain("هاتف أرضي");
    expect(html).toContain("واتساب غير متاح لهذا الرقم");
  });
  it("shows a foreign country tag", () => {
    const html = renderToStaticMarkup(
      <SupportContactActions phone="0501234567" name="س" requestNumber="2" />,
    );
    expect(html).toContain("السعودية");
    expect(html).toContain("wa.me/966501234567");
  });
  it("never builds links for an invalid or missing number", () => {
    for (const phone of ["12-34", "unknown", null]) {
      const html = renderToStaticMarkup(
        <SupportContactActions phone={phone} name="س" requestNumber="3" />,
      );
      expect(html).not.toContain("href=");
      expect(html).not.toContain("<button");
    }
    expect(
      renderToStaticMarkup(
        <SupportContactActions phone="12-34" name="س" requestNumber="3" />,
      ),
    ).toContain("رقم غير صالح للاتصال");
  });
  it("both tables use the contact actions for every site", () => {
    for (const path of [
      "./components/support-requests-list.tsx",
      "./components/institutional-support-requests-list.tsx",
    ]) {
      const source = read(path);
      expect(source).toContain("<SupportContactActions");
      expect(source).not.toMatch(
        /reportsEnabled \? \(\s*<>[\s\S]*?<SupportContactActions/,
      );
    }
    expect(read("./components/support-requests-list.tsx")).toContain(
      "whatsappNumber={item.whatsapp_number ?? null}",
    );
  });
});

describe("V5-SCOPE-04: every site shares the tabs and quick actions; only backend capabilities are gated", () => {
  it("renders the status tabs and the actions menu for all deployments", () => {
    for (const path of [
      "./components/support-requests-list.tsx",
      "./components/institutional-support-requests-list.tsx",
    ]) {
      const source = read(path);
      expect(source).toContain("<SupportStorageTabs");
      expect(source).not.toMatch(
        /toolbar=\{\s*reportsEnabled \? \(\s*<SupportStatusTabs/,
      );
      expect(source).toContain("<SupportRowActions");
      expect(source).not.toMatch(/\{reportsEnabled \? \(\s*<SupportRowActions/);
      expect(source).toContain("الإجراءات");
      // Storage and reporting are independent Backend capabilities across every deployment.
      expect(source).toContain("enabled={storageEnabled}");
      expect(source).toContain("softDelete={storageEnabled}");
      expect(source).toContain(
        "useSupportStats(query, statsKey, reportsEnabled)",
      );
    }
  });
});
