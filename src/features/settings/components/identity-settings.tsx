"use client";

import { useEffect, useState } from "react";

import { Button, Input, Skeleton } from "@/shared/components/ui/primitives";
import { FormField } from "@/shared/components/ui/forms";
import { ErrorState } from "@/shared/components/ui/feedback";

import type {
  SiteIdentity,
  SiteIdentityImageSlot,
  SiteIdentityUpdate,
} from "../settings.contracts";
import {
  deleteIdentityImage,
  getIdentity,
  SettingsClientError,
  updateIdentity,
  uploadIdentityImage,
} from "../settings.client";
import styles from "./settings.module.css";

type TextKey = keyof SiteIdentityUpdate;

const textFields: Array<{ key: TextKey; label: string; multiline?: boolean; dir: "rtl" | "ltr"; max: number }> = [
  { key: "name_ar", label: "اسم المؤسسة بالعربية", dir: "rtl", max: 150 },
  { key: "name_en", label: "اسم المؤسسة بالإنجليزية", dir: "ltr", max: 150 },
  { key: "description_ar", label: "الوصف بالعربية", multiline: true, dir: "rtl", max: 500 },
  { key: "description_en", label: "الوصف بالإنجليزية", multiline: true, dir: "ltr", max: 500 },
];

const colorFields: Array<{ key: TextKey; label: string }> = [
  { key: "primary_color", label: "اللون الأساسي" },
  { key: "secondary_color", label: "اللون الثانوي" },
];

const imageSlots: Array<{ slot: SiteIdentityImageSlot; label: string; hint: string; accept: string }> = [
  { slot: "logo", label: "الشعار", hint: "PNG أو JPG أو WebP، حتى 2 ميجابايت.", accept: "image/png,image/jpeg,image/webp" },
  { slot: "logo_dark", label: "شعار الوضع الداكن (اختياري)", hint: "PNG أو JPG أو WebP، حتى 2 ميجابايت.", accept: "image/png,image/jpeg,image/webp" },
  { slot: "favicon", label: "أيقونة الموقع (Favicon)", hint: "صورة مربعة PNG أو JPG، 48 بكسل على الأقل، حتى 512 كيلوبايت.", accept: "image/png,image/jpeg" },
];

const keys: TextKey[] = [...textFields.map((field) => field.key), ...colorFields.map((field) => field.key)];
const hex = /^#[0-9A-Fa-f]{6}$/;

function valuesOf(identity: SiteIdentity): Record<TextKey, string> {
  return Object.fromEntries(keys.map((key) => [key, identity[key] ?? ""])) as Record<TextKey, string>;
}

export function IdentitySettings() {
  const [identity, setIdentity] = useState<SiteIdentity>();
  const [values, setValues] = useState<Record<TextKey, string>>();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [busySlot, setBusySlot] = useState<SiteIdentityImageSlot>();
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const result = await getIdentity(controller.signal);
        if (active) {
          setIdentity(result);
          setValues(valuesOf(result));
        }
      } catch (reason) {
        if (active) setLoadError(reason instanceof Error ? reason.message : "تعذر التحميل.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  if (loading) {
    return (
      <div className={styles.loadingGrid} aria-busy="true" aria-label="جار التحميل">
        <Skeleton className={styles.cardSkeleton ?? ""} />
        <Skeleton className={styles.cardSkeleton ?? ""} />
      </div>
    );
  }
  if (loadError || !identity || !values) {
    return <ErrorState title="تعذر تحميل هوية الموقع" description={loadError} retryLabel="إعادة المحاولة" onRetry={() => setReloadKey((key) => key + 1)} />;
  }

  const initial = valuesOf(identity);
  const dirty = keys.some((key) => values[key] !== initial[key]);
  const hasName = values.name_ar.trim() !== "" || values.name_en.trim() !== "";
  const invalidColor = colorFields.some(({ key }) => values[key] !== "" && !hex.test(values[key]));

  const fail = (reason: unknown, fallback: string) => {
    setError(reason instanceof Error ? reason.message : fallback);
    setFieldErrors(reason instanceof SettingsClientError ? (reason.fieldErrors ?? {}) : {});
  };

  const save = async () => {
    if (saving || !dirty || !hasName || invalidColor) return;
    setSaving(true);
    setError("");
    setNotice("");
    setFieldErrors({});
    try {
      const changes = Object.fromEntries(
        keys.filter((key) => values[key] !== initial[key]).map((key) => [key, values[key].trim() === "" ? null : values[key].trim()]),
      ) as SiteIdentityUpdate;
      const result = await updateIdentity(changes);
      setIdentity(result);
      setValues(valuesOf(result));
      setNotice("تم حفظ هوية الموقع.");
    } catch (reason) {
      fail(reason, "تعذر حفظ هوية الموقع.");
    } finally {
      setSaving(false);
    }
  };

  const upload = async (slot: SiteIdentityImageSlot, file: File | undefined) => {
    if (!file || busySlot) return;
    setBusySlot(slot);
    setError("");
    setNotice("");
    try {
      const result = await uploadIdentityImage(slot, file);
      setIdentity(result);
      setNotice("تم رفع الصورة.");
    } catch (reason) {
      fail(reason, "تعذر رفع الصورة.");
    } finally {
      setBusySlot(undefined);
    }
  };

  const remove = async (slot: SiteIdentityImageSlot) => {
    if (busySlot) return;
    setBusySlot(slot);
    setError("");
    setNotice("");
    try {
      setIdentity(await deleteIdentityImage(slot));
      setNotice("تمت إزالة الصورة.");
    } catch (reason) {
      fail(reason, "تعذر إزالة الصورة.");
    } finally {
      setBusySlot(undefined);
    }
  };

  const imageUrl = (slot: SiteIdentityImageSlot) =>
    slot === "logo" ? identity.logo_url : slot === "logo_dark" ? identity.logo_dark_url : identity.favicon_url;

  return (
    <div className={styles.sectionStack}>
      <header className={styles.sectionHeading}>
        <div>
          <span className={styles.kicker}>{identity.source === "cms" ? "محفوظة في النظام" : "غير محفوظة بعد"}</span>
          <h2>هوية الموقع العام</h2>
          <p>
            الاسم والوصف والشعار والألوان التي يقرؤها الموقع العام من النظام. بيانات التواصل في تبويب
            «بيانات التواصل والمنشأة»، وهوية لوحة التحكم تُضبط من إعدادات النشر.
          </p>
        </div>
      </header>

      {error && <p className={styles.errorNotice} role="alert">{error}</p>}
      {notice && <p className={styles.successNotice} role="status">{notice}</p>}

      <section className={`${styles.settingCard} ${styles.wideCard}`} aria-labelledby="identity-text">
        <header>
          <div>
            <h3 id="identity-text">الاسم والوصف والألوان</h3>
            <p>اسم واحد على الأقل مطلوب. الوصف نص عادي دون وسوم.</p>
          </div>
        </header>
        <div className={styles.formGrid}>
          {textFields.map((field) => (
            <FormField
              key={field.key}
              label={field.label}
              error={Boolean(fieldErrors[field.key])}
              message={fieldErrors[field.key]?.[0]}
            >
              {field.multiline ? (
                <textarea
                  className="ui-input ui-focus"
                  dir={field.dir}
                  rows={3}
                  maxLength={field.max}
                  value={values[field.key]}
                  onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}
                />
              ) : (
                <Input
                  dir={field.dir}
                  maxLength={field.max}
                  value={values[field.key]}
                  onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}
                />
              )}
            </FormField>
          ))}
          {colorFields.map((field) => {
            const invalid = values[field.key] !== "" && !hex.test(values[field.key]);
            return (
              <FormField
                key={field.key}
                label={field.label}
                description="بصيغة ‎#RRGGBB، أو اتركه فارغًا."
                error={invalid || Boolean(fieldErrors[field.key])}
                message={invalid ? "اكتب اللون بصيغة ‎#RRGGBB." : fieldErrors[field.key]?.[0]}
              >
                <Input
                  dir="ltr"
                  inputMode="text"
                  placeholder="#1B3A36"
                  maxLength={7}
                  value={values[field.key]}
                  style={hex.test(values[field.key]) ? { borderInlineStart: `1.25rem solid ${values[field.key]}` } : undefined}
                  onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}
                />
              </FormField>
            );
          })}
        </div>
        <footer>
          <Button onClick={save} loading={saving} disabled={!dirty || !hasName || invalidColor}>
            حفظ الهوية
          </Button>
        </footer>
      </section>

      <div className={styles.cardGrid}>
        {imageSlots.map(({ slot, label, hint, accept }) => {
          const url = imageUrl(slot);
          return (
            <section key={slot} className={styles.settingCard} aria-label={label}>
              <header>
                <div>
                  <h3>{label}</h3>
                  <p>{hint}</p>
                </div>
              </header>
              <div className={styles.formGrid}>
                {url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- backend media origin, already allowed by the CSP
                  <img src={url} alt={label} style={{ maxHeight: 96, maxWidth: "100%", objectFit: "contain" }} />
                ) : (
                  <p>لا توجد صورة.</p>
                )}
                <FormField label="اختيار صورة">
                  <Input
                    type="file"
                    accept={accept}
                    disabled={!hasName || identity.source !== "cms" || busySlot !== undefined}
                    onChange={(event) => {
                      void upload(slot, event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </FormField>
              </div>
              <footer>
                <Button variant="secondary" onClick={() => remove(slot)} disabled={!url || busySlot !== undefined} loading={busySlot === slot}>
                  إزالة الصورة
                </Button>
              </footer>
            </section>
          );
        })}
      </div>
    </div>
  );
}
