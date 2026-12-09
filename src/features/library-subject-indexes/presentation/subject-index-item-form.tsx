"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Card, Input } from "@/shared/components/ui";
import { subjectIndexItemPayload } from "../application/subject-indexes.form";
import {
  createSubjectIndexItem,
  updateSubjectIndexItem,
} from "../application/subject-indexes.client";
import {
  emptySubjectIndexItemForm,
  type SubjectIndexItem,
  type SubjectIndexItemFormValues,
} from "../domain/subject-indexes.contracts";
import { subjectIndexItemFormValues } from "./subject-indexes.presentation";
import { subjectIndexRouteContext, type SubjectIndexRouteContext } from "../domain/subject-index-route-context";
import styles from "./subject-indexes.module.css";

type FieldErrors = Record<string, string[]>;

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string[] | undefined;
  children: React.ReactNode;
}) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      {children}
      {error?.[0] && <em role="alert">{error[0]}</em>}
    </label>
  );
}

export function SubjectIndexItemForm({
  subjectIndexId,
  initial,
  routeContext = subjectIndexRouteContext,
}: {
  subjectIndexId: number | string;
  initial?: SubjectIndexItem;
  routeContext?: SubjectIndexRouteContext;
}) {
  const router = useRouter();
  const editing = initial !== undefined;
  const [values, setValues] = useState<SubjectIndexItemFormValues>(
    initial ? subjectIndexItemFormValues(initial) : emptySubjectIndexItemForm,
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function setField<K extends keyof SubjectIndexItemFormValues>(
    field: K,
    value: SubjectIndexItemFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!values.title.trim()) {
      setErrors({ title: ["العنوان مطلوب."] });
      return;
    }
    setSubmitting(true);
    setErrors({});
    setGlobalError(null);
    try {
      const payload = subjectIndexItemPayload(values);
      if (initial)
        await updateSubjectIndexItem(subjectIndexId, initial.id, payload, routeContext.type);
      else await createSubjectIndexItem(subjectIndexId, payload, routeContext.type);
      router.replace(
        `${routeContext.basePath}/${subjectIndexId}?notice=${editing ? "item-updated" : "item-created"}`,
      );
      router.refresh();
    } catch (reason) {
      if (reason && typeof reason === "object" && "fieldErrors" in reason) {
        const fieldErrors = (reason as { fieldErrors?: FieldErrors })
          .fieldErrors;
        if (fieldErrors) setErrors(fieldErrors);
      }
      setGlobalError(
        reason instanceof Error ? reason.message : "تعذر حفظ العنصر.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      className={styles.form}
      dir="rtl"
      noValidate
      onSubmit={(event) => void submit(event)}
    >
      {globalError && (
        <Alert variant="error" title="تعذر حفظ العنصر">
          {globalError}
        </Alert>
      )}
      <Card className={styles.formCard ?? ""}>
        <div className={styles.sectionHeading}>
          <h2>{editing ? "تعديل عنصر الفهرس" : "إضافة عنوان أو كتاب"}</h2>
          <p>
            يرتبط العنصر بهذا الفهرس فقط؛ لا يمكن نقله إلى فهرس آخر من هذه
            الشاشة.
          </p>
        </div>
        <div className={styles.formGrid}>
          <Field label="العنوان *" error={errors.title}>
            <Input
              value={values.title}
              maxLength={255}
              onChange={(event) => setField("title", event.target.value)}
            />
          </Field>
          <Field label="العنوان وملحقاته" error={errors.attachments}>
            <Input
              value={values.attachments}
              maxLength={255}
              onChange={(event) => setField("attachments", event.target.value)}
            />
          </Field>
          <Field label="الناشر" error={errors.publisher}>
            <Input
              value={values.publisher}
              maxLength={255}
              onChange={(event) => setField("publisher", event.target.value)}
            />
          </Field>
          <Field label="الطبعة" error={errors.edition}>
            <Input
              value={values.edition}
              maxLength={255}
              onChange={(event) => setField("edition", event.target.value)}
            />
          </Field>
          <Field label="سنة النشر" error={errors.publication_year}>
            <Input
              value={values.publication_year}
              maxLength={255}
              onChange={(event) =>
                setField("publication_year", event.target.value)
              }
            />
          </Field>
          <Field label="التصنيف" error={errors.classification}>
            <Input
              value={values.classification}
              maxLength={255}
              onChange={(event) =>
                setField("classification", event.target.value)
              }
            />
          </Field>
          <Field label="الملاحظات" error={errors.notes}>
            <textarea
              className="ui-textarea"
              rows={5}
              value={values.notes}
              onChange={(event) => setField("notes", event.target.value)}
            />
          </Field>
        </div>
      </Card>
      <div className={styles.actions}>
        <Link
          href={`${routeContext.basePath}/${subjectIndexId}`}
          className="ui-button ui-button--secondary ui-focus"
        >
          إلغاء
        </Link>
        <Button type="submit" loading={submitting} disabled={submitting}>
          {editing ? "حفظ التعديلات" : "إضافة العنصر"}
        </Button>
      </div>
    </form>
  );
}
