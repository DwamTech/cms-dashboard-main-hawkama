"use client";

import { useEffect, useState, type FormEvent } from "react";

import { PageContainer } from "@/shared/components/layout/page-container";
import { HeroSection } from "@/shared/components/ui";
import { Button, Skeleton } from "@/shared/components/ui/primitives";
import { ErrorState } from "@/shared/components/ui/feedback";
import { toEnglishDigits } from "@/shared/lib/arabic-format";

import {
  facilityStatFields,
  facilityStatsSchema,
  type FacilityStatKey,
} from "../facility-stats.contracts";
import styles from "./facility-stats.module.css";

type Values = Record<FacilityStatKey, string>;
const empty: Values = {
  partnerships: "",
  publications: "",
  institutions: "",
  individuals: "",
};

async function call(method: "GET" | "PUT", body?: Values) {
  const response = await fetch("/api/facility-stats", {
    method,
    credentials: "same-origin",
    ...(body
      ? {
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const payload = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: unknown;
    error?: { message?: string; fieldErrors?: Record<string, string[]> };
  } | null;
  if (!response.ok || !payload?.success)
    throw Object.assign(
      new Error(payload?.error?.message ?? "تعذر إكمال العملية."),
      { fieldErrors: payload?.error?.fieldErrors },
    );
  return facilityStatsSchema.parse(payload.data);
}

const asValues = (stats: Record<FacilityStatKey, number>): Values => ({
  partnerships: String(stats.partnerships),
  publications: String(stats.publications),
  institutions: String(stats.institutions),
  individuals: String(stats.individuals),
});

/** What visitors see for a typed value: a number, or 0 when empty or unreadable. */
function previewNumber(value: string): string {
  const digits = toEnglishDigits(value).replace(/[\s,،٬_]/g, "");
  return /^\d+$/.test(digits) ? String(Number(digits)) : "0";
}

export function FacilityStatsView() {
  const [values, setValues] = useState<Values>(empty);
  const [saved, setSaved] = useState<Values>(empty);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    let active = true;
    call("GET")
      .then((stats) => {
        if (!active) return;
        setValues(asValues(stats));
        setSaved(asValues(stats));
        setLoadError("");
      })
      .catch((reason: unknown) => {
        if (active)
          setLoadError(
            reason instanceof Error ? reason.message : "تعذر التحميل.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const dirty = facilityStatFields.some(
    ({ key }) => values[key] !== saved[key],
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    setFieldErrors({});
    try {
      const stats = await call("PUT", values);
      setValues(asValues(stats));
      setSaved(asValues(stats));
      setNotice("تم الحفظ. الأرقام الجديدة ظاهرة الآن في الصفحة الرئيسية للموقع.");
    } catch (reason) {
      const typed = reason as Error & {
        fieldErrors?: Record<string, string[]>;
      };
      setFieldErrors(typed.fieldErrors ?? {});
      setError(typed.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageContainer
      header={
        <HeroSection
          eyebrow="الواجهة العامة"
          title="إحصائيات المنشأة"
          description="الأرقام التي تظهر للزوار في قسم «إحصائيات الوقف» بالصفحة الرئيسية للموقع. اكتب الأرقام هنا، وتتحدث الصفحة الرئيسية تلقائيًا."
        />
      }
    >
      <main className={styles.page}>
        {loading ? (
          <Skeleton className={styles.skeleton ?? ""} aria-label="جار التحميل" />
        ) : loadError ? (
          <ErrorState
            retryLabel="إعادة المحاولة"
            title="تعذر تحميل الإحصائيات"
            description={loadError}
            onRetry={() => {
              setLoading(true);
              setReloadKey((value) => value + 1);
            }}
          />
        ) : (
          <>
            <aside className={styles.hint} role="note">
              <span aria-hidden="true">i</span>
              <p>
                الرقم الذي تتركه فارغًا يظهر للزوار <strong>0</strong>. لا حاجة
                لكتابة علامات أو كلمات، رقم فقط، ويمكنك استخدام الأرقام العربية
                أو الإنجليزية.
              </p>
            </aside>

            <form className={styles.form} onSubmit={(event) => void submit(event)}>
              <div className={styles.grid}>
                {facilityStatFields.map(({ key, label, caption, example }) => (
                  <label
                    key={key}
                    className={`${styles.field} ${fieldErrors[key]?.[0] ? styles.fieldError : ""}`}
                  >
                    <span className={styles.label}>{label}</span>
                    <small>{caption}</small>
                    <input
                      value={values[key]}
                      inputMode="numeric"
                      autoComplete="off"
                      dir="ltr"
                      placeholder={`مثال: ${example}`}
                      disabled={saving}
                      aria-invalid={Boolean(fieldErrors[key]?.[0])}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          [key]: event.target.value,
                        }))
                      }
                    />
                    {fieldErrors[key]?.[0] && (
                      <em role="alert">{fieldErrors[key][0]}</em>
                    )}
                  </label>
                ))}
              </div>

              <section className={styles.preview} aria-label="معاينة ما يراه الزوار">
                <h2>هكذا تظهر للزوار</h2>
                <ul>
                  {facilityStatFields.map(({ key, label }, index) => (
                    <li key={key} className={index === 0 ? styles.first : undefined}>
                      <strong>{previewNumber(values[key])}</strong>
                      <span>{label}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {notice && (
                <p className={styles.success} role="status">
                  {notice}
                </p>
              )}
              {error && (
                <p className={styles.errorNotice} role="alert">
                  {error}
                </p>
              )}
              <div className={styles.actions}>
                <Button type="submit" loading={saving} disabled={saving || !dirty}>
                  حفظ الإحصائيات
                </Button>
                {dirty && !saving && (
                  <button
                    type="button"
                    className={styles.reset}
                    onClick={() => setValues(saved)}
                  >
                    تراجع عن التعديلات
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </main>
    </PageContainer>
  );
}
