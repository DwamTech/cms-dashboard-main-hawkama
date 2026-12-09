"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/shared/components/ui/primitives";
import { Dialog } from "@/shared/components/ui/overlays";
import { Select } from "@/shared/components/ui/forms";

import type {
  DomainKey,
  Insights,
  InsightsSettings,
} from "../insights.contracts";
import {
  periodPresets,
  resolvePreset,
  type PresetKey,
  type ReportQuery,
} from "../period";
import { bucketLabel } from "./charts";
import {
  ContentPanel,
  FeedbackPanel,
  OverviewPanel,
  SatisfactionPanel,
  SupportPanel,
} from "./panels";
import { GovernancePanel } from "./governance-panel";
import styles from "./insights.module.css";

export type TabKey = "overview" | DomainKey;

const tabIcons: Record<TabKey, string> = {
  overview: "M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z",
  support:
    "M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10Z",
  feedback: "M4 5h16v11H8l-4 4zM8 9h8M8 12h5",
  satisfaction:
    "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  governance: "M4 10l8-6 8 6M6 10v8M10 10v8M14 10v8M18 10v8M4 20h16",
  content: "M5 4h11l3 3v13H5zM8 9h8M8 13h8M8 17h5",
};

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function InsightsWorkspace({
  data,
  query,
  tab,
  isAdmin,
  canEditGovernance,
}: {
  data: Insights;
  query: ReportQuery;
  tab: TabKey;
  isAdmin: boolean;
  canEditGovernance: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [customFrom, setCustomFrom] = useState(query.from);
  const [customTo, setCustomTo] = useState(query.to);
  const [targetsOpen, setTargetsOpen] = useState(false);

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: "overview", label: "نظرة عامة" },
    ...data.enabled,
  ];
  const active: TabKey = tabs.some((item) => item.key === tab)
    ? tab
    : "overview";

  function go(next: Partial<ReportQuery> & { tab?: TabKey }) {
    const merged = { ...query, ...next };
    const params = new URLSearchParams();
    const nextTab = next.tab ?? active;
    if (nextTab !== "overview") params.set("tab", nextTab);
    params.set("preset", merged.preset);
    if (merged.preset === "custom") {
      params.set("from", merged.from);
      params.set("to", merged.to);
    }
    if (!merged.compare) params.set("compare", "0");
    startTransition(() =>
      router.replace(`${pathname}?${params}`, { scroll: false }),
    );
  }

  const pdfDomain = active === "overview" ? "all" : active;
  const pdfHref = `/api/insights/pdf?${new URLSearchParams({
    domain: pdfDomain,
    date_from: data.period.date_from,
    date_to: data.period.date_to,
    compare: query.compare ? "1" : "0",
  })}`;

  const panel = (() => {
    const d = data.domains;
    switch (active) {
      case "support":
        return d.support && <SupportPanel data={d.support} />;
      case "feedback":
        return d.feedback && <FeedbackPanel data={d.feedback} />;
      case "satisfaction":
        return (
          d.satisfaction && (
            <SatisfactionPanel
              data={d.satisfaction}
              target={data.settings.satisfaction_target}
            />
          )
        );
      case "governance":
        return (
          d.governance && (
            <GovernancePanel
              data={d.governance}
              canEdit={canEditGovernance}
              onChanged={() => router.refresh()}
            />
          )
        );
      case "content":
        return d.content && <ContentPanel data={d.content} />;
      default:
        return <OverviewPanel data={data} onOpen={(key) => go({ tab: key })} />;
    }
  })();

  return (
    <main className={styles.page} aria-busy={pending || undefined}>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <div>
            <span className={styles.eyebrow}>التقارير والتحليلات</span>
            <h1>لوحة التقارير الإدارية</h1>
            <p>
              مؤشرات الدعم والشكاوى والرضا والحوكمة لفترة تختارها، مع مقارنة
              بالفترة السابقة وتصدير PDF رسمي لكل تقرير.
            </p>
          </div>
          <div className={styles.headerActions}>
            {isAdmin && (
              <Button variant="secondary" onClick={() => setTargetsOpen(true)}>
                المستهدفات
              </Button>
            )}
            <a
              className={`ui-button ui-button--primary ui-focus ${styles.pdfButton}`}
              href={pdfHref}
              download
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7 3h7l5 5v13H7zM14 3v5h5M12 11v6m-2.5-2.5L12 17l2.5-2.5" />
              </svg>
              {active === "overview"
                ? "تصدير التقرير الشامل PDF"
                : "تصدير هذا التقرير PDF"}
            </a>
          </div>
        </div>

        <div
          className={styles.periodBar}
          role="group"
          aria-label="فترة التقرير"
        >
          <label className={styles.periodField}>
            <span>الفترة</span>
            <Select
              value={query.preset}
              aria-label="اختر الفترة"
              options={periodPresets.map((item) => ({
                value: item.key,
                label: item.label,
              }))}
              onValueChange={(value) => {
                const preset = value as PresetKey;
                if (preset === "custom") {
                  go({ preset, from: customFrom, to: customTo });
                } else {
                  const range = resolvePreset(preset);
                  setCustomFrom(range.from);
                  setCustomTo(range.to);
                  go({ preset, ...range });
                }
              }}
            />
          </label>
          {query.preset === "custom" && (
            <form
              className={styles.customRange}
              onSubmit={(event) => {
                event.preventDefault();
                if (customFrom && customTo && customFrom <= customTo)
                  go({ preset: "custom", from: customFrom, to: customTo });
              }}
            >
              <label>
                <span>من</span>
                <input
                  type="date"
                  value={customFrom}
                  max={customTo}
                  onChange={(e) => setCustomFrom(e.target.value)}
                />
              </label>
              <label>
                <span>إلى</span>
                <input
                  type="date"
                  value={customTo}
                  min={customFrom}
                  onChange={(e) => setCustomTo(e.target.value)}
                />
              </label>
              <Button
                type="submit"
                variant="secondary"
                disabled={!customFrom || !customTo || customFrom > customTo}
              >
                تطبيق
              </Button>
            </form>
          )}
          <label className={styles.compareToggle}>
            <input
              type="checkbox"
              checked={query.compare}
              onChange={(e) => go({ compare: e.target.checked })}
            />
            <span>مقارنة بالفترة السابقة</span>
          </label>
          <p className={styles.periodSummary}>
            {bucketLabel(data.period.date_from, true)} —{" "}
            {bucketLabel(data.period.date_to, true)}
            <small>
              {data.period.days} يومًا
              {data.previous &&
                ` · مقارنة بـ ${bucketLabel(data.previous.date_from, true)} — ${bucketLabel(data.previous.date_to, true)}`}
            </small>
          </p>
        </div>

        <nav className={styles.tabs} aria-label="أقسام التقارير">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-current={active === item.key ? "page" : undefined}
              className={active === item.key ? styles.tabActive : undefined}
              onClick={() => go({ tab: item.key })}
            >
              <Icon d={tabIcons[item.key]} />
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <section
        className={`${styles.panel} ${pending ? styles.panelBusy : ""}`}
        aria-live="polite"
      >
        {panel}
      </section>

      <footer className={styles.footnote}>
        آخر تحديث للأرقام: {data.generated_at} (
        {data.period.timezone_label ?? data.period.timezone}) · لا تتضمن
        التقارير بيانات شخصية لمقدمي الطلبات.
      </footer>

      {isAdmin && (
        <TargetsDialog
          open={targetsOpen}
          settings={data.settings}
          onClose={() => setTargetsOpen(false)}
          onSaved={() => {
            setTargetsOpen(false);
            router.refresh();
          }}
        />
      )}
    </main>
  );
}

const targetFields: Array<{
  key: keyof InsightsSettings;
  label: string;
  hint: string;
  unit: string;
  max: number;
}> = [
  {
    key: "support_target_days",
    label: "المدة المستهدفة لمعالجة طلب الدعم",
    hint: "من الاستلام حتى القبول أو الرفض",
    unit: "يوم",
    max: 365,
  },
  {
    key: "feedback_target_days",
    label: "المدة المستهدفة لمعالجة الشكوى أو المقترح",
    hint: "من الاستلام حتى الإغلاق",
    unit: "يوم",
    max: 180,
  },
  {
    key: "satisfaction_target",
    label: "مؤشر الرضا المستهدف",
    hint: "نسبة التقييمات 4 و5",
    unit: "%",
    max: 100,
  },
];

function TargetsDialog({
  open,
  settings,
  onClose,
  onSaved,
}: {
  open: boolean;
  settings: InsightsSettings;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(
      Object.entries(settings).map(([key, value]) => [key, String(value)]),
    ),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/insights/settings", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          Object.fromEntries(
            Object.entries(values).map(([key, value]) => [key, Number(value)]),
          ),
        ),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(payload?.message ?? "تعذر الحفظ.");
      }
      onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر الحفظ.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="مستهدفات التقارير"
      footer={
        <div className={styles.dialogFooter}>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            إلغاء
          </Button>
          <Button loading={saving} onClick={() => void save()}>
            حفظ المستهدفات
          </Button>
        </div>
      }
    >
      <p className={styles.dialogIntro}>
        تُقارن بها المؤشرات وتظهر في التقارير وملفات PDF، وتُحدد ما يحتاج انتباه
        الإدارة.
      </p>
      <div className={styles.targets}>
        {targetFields.map((field) => (
          <label key={field.key}>
            <span>{field.label}</span>
            <small>{field.hint}</small>
            <span className={styles.targetInput}>
              <input
                type="number"
                min={1}
                max={field.max}
                value={values[field.key] ?? ""}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    [field.key]: event.target.value,
                  }))
                }
              />
              <b>{field.unit}</b>
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p className={styles.formError} role="alert">
          {error}
        </p>
      )}
    </Dialog>
  );
}
