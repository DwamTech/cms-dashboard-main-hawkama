import { afterEach, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});
it("renders English digits in real overview, deleted tab, detail values and dates without rewriting input", async () => {
  vi.stubEnv("NEXT_PUBLIC_BINQASIM_ENGLISH_DIGITS", "true");
  vi.resetModules();
  const { SupportDashboardOverview } =
    await import("@/features/support-requests/components/support-dashboard-overview");
  const { SupportStatusTabs } =
    await import("@/features/support-requests/components/support-status-tabs");
  const { SupportDetailsCard } =
    await import("@/features/support-requests/components/support-detail-parts");
  const { formatFeedbackDate } =
    await import("@/features/feedback/feedback.contracts");
  const summary = {
    total: 1,
    by_status: { pending: 1, deleted: 5 },
    undated: 0,
    trend: [{ date: "2026-11", count: 1 }],
  };
  const data = {
    individual: summary,
    institutional: summary,
    interval: "month" as const,
    timezone: "Etc/GMT-3",
  };
  const before = JSON.stringify(data);
  const html = renderToStaticMarkup(
    <>
      <SupportDashboardOverview data={data} query={{}} />
      <SupportStatusTabs
        value="deleted"
        counts={summary.by_status}
        total={summary.total}
        controls="table"
        onChange={() => {}}
      />
      <SupportDetailsCard title="الهاتف" items={[["الرقم", "٠٥٠١٢٣٤٥٦٧"]]} />
    </>,
  );
  expect(html).not.toMatch(/[٠-٩۰-۹]/);
  expect(html).toContain('aria-label="5 طلب"');
  expect(html).toContain("0501234567");
  expect(html).not.toContain("<dt>محذوف</dt>");
  expect(JSON.stringify(data)).toBe(before);
  expect(formatFeedbackDate("2026-11-11T10:30:00Z")).not.toMatch(/[٠-٩]/);
});
it("uses the official SAR asset only for SAR and preserves exact multi-currency minor arithmetic", async () => {
  const { DonationMoney } =
    await import("@/shared/components/currency/donation-money");
  const { BinqasimSupportProvider } =
    await import("@/features/website/deployment-context");
  const sar = renderToStaticMarkup(
    <BinqasimSupportProvider enabled>
      <DonationMoney minor="800000" currency="SAR" />
    </BinqasimSupportProvider>,
  );
  expect(sar).toContain("8,000.00");
  expect(sar).toContain("ريال سعودي");
  expect(sar).not.toContain(" BHD");
  const bhd = renderToStaticMarkup(
    <BinqasimSupportProvider enabled>
      <DonationMoney minor="12345" currency="BHD" />
    </BinqasimSupportProvider>,
  );
  expect(bhd).toBe("12.345 BHD");
  const other = renderToStaticMarkup(
    <DonationMoney minor="800000" currency="SAR" />,
  );
  expect(other).toBe("8,000.00 SAR");
});
