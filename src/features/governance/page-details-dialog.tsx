"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button, Dialog } from "@/shared/components/ui";
import { usePageSection } from "./client";
import type { GovernancePage } from "./contracts";
import { PageDetailsFields, type PageDetails } from "./page-details-fields";
import styles from "./governance.module.css";

function details(page: GovernancePage): PageDetails {
  return {
    is_section: page.is_section,
    parent_id: page.parent_id,
    title: page.title,
    slug: page.slug,
    description: page.description,
    sort_order: page.sort_order,
    is_published: page.is_published,
  };
}

export function PageDetailsDialog({
  page,
  onClose,
  onSaved,
}: {
  page: GovernancePage;
  onClose: () => void;
  onSaved: (page: GovernancePage) => void;
}) {
  const { api: governanceApi } = usePageSection();
  const [values, setValues] = useState(() => details(page));
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    governanceApi<GovernancePage>(`/${page.id}`)
      .then((latest) => {
        if (active) {
          setValues(details(latest));
          setLoaded(true);
        }
      })
      .catch((reason) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "تعذر تحميل بيانات الصفحة.",
          );
      });
    return () => {
      active = false;
    };
  }, [page.id, attempt, governanceApi]);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!loaded || busy) return;
    setBusy(true);
    setError("");
    try {
      const updated = await governanceApi<GovernancePage>(`/${page.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      onSaved(updated);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "تعذر حفظ بيانات الصفحة.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      title="تعديل بيانات الصفحة"
      size="wide"
      dismissible={!busy}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
      footer={
        <div className={styles.actions}>
          <Button
            type="submit"
            form="governance-page-details-form"
            disabled={!loaded}
            loading={busy}
          >
            حفظ بيانات الصفحة
          </Button>
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            إلغاء
          </Button>
        </div>
      }
    >
      <form
        id="governance-page-details-form"
        onSubmit={(event) => void save(event)}
        className={styles.detailsForm}
      >
        <p className={styles.muted}>
          عدّل عنوان الصفحة ورابطها ووصفها وإعدادات النشر.
        </p>
        {error && (
          <div className={styles.message} role="alert">
            {error}
            {!loaded && (
              <Button
                variant="secondary"
                onClick={() => {
                  setError("");
                  setAttempt((current) => current + 1);
                }}
              >
                إعادة المحاولة
              </Button>
            )}
          </div>
        )}
        {!loaded && !error && <p role="status">جارٍ تحميل بيانات الصفحة…</p>}
        <fieldset disabled={!loaded || busy} className={styles.detailsFieldset}>
          <PageDetailsFields
            pageId={page.id}
            values={values}
            onChange={(next) =>
              setValues((current) => ({ ...current, ...next }))
            }
          />
        </fieldset>
      </form>
    </Dialog>
  );
}
