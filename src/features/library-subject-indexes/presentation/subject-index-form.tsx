"use client";
import { displayDigits } from "@/shared/lib/arabic-format";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Card, Input } from "@/shared/components/ui";
import {
  createSubjectIndexPayload,
  updateSubjectIndexPayload,
  validateSubjectIndexForm,
} from "../application/subject-indexes.form";
import {
  createSubjectIndex,
  deleteSubjectIndexPdf,
  updateSubjectIndex,
  uploadSubjectIndexPdf,
  deleteSubjectIndexWord,
  uploadSubjectIndexWord,
} from "../application/subject-indexes.client";
import {
  emptySubjectIndexForm,
  type SubjectIndex,
  type SubjectIndexFormValues,
} from "../domain/subject-indexes.contracts";
import { subjectIndexFormValues } from "./subject-indexes.presentation";
import {
  subjectIndexRouteContext,
  type SubjectIndexRouteContext,
} from "../domain/subject-index-route-context";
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

export function SubjectIndexForm({
  initial,
  routeContext = subjectIndexRouteContext,
}: {
  initial?: SubjectIndex;
  routeContext?: SubjectIndexRouteContext;
}) {
  const router = useRouter();
  const editing = initial !== undefined;
  const [values, setValues] = useState<SubjectIndexFormValues>(
    initial ? subjectIndexFormValues(initial) : emptySubjectIndexForm,
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [removePdf, setRemovePdf] = useState(false);
  const [wordFile, setWordFile] = useState<File | null>(null);
  const [removeWord, setRemoveWord] = useState(false);
  const [wordUrl, setWordUrl] = useState(initial?.word_url ?? null);
  const [pdfUrl, setPdfUrl] = useState(initial?.pdf_url ?? null);
  const [savedId, setSavedId] = useState<number | null>(null);

  function setField<K extends keyof SubjectIndexFormValues>(
    field: K,
    value: SubjectIndexFormValues[K],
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
    const nextErrors = validateSubjectIndexForm(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setGlobalError("راجع الحقول المحددة ثم حاول مرة أخرى.");
      return;
    }
    if (pdfFile && (pdfFile.size > 20 * 1024 * 1024 || pdfFile.size === 0 || !pdfFile.name.toLowerCase().endsWith(".pdf"))) {
      setErrors({ pdf: [displayDigits("اختر ملف PDF بحجم لا يتجاوز ٢٠ ميغابايت.")] });
      setGlobalError("راجع ملف PDF ثم حاول مرة أخرى.");
      return;
    }
    if (wordFile && (wordFile.size > 20 * 1024 * 1024 || wordFile.size === 0 || !wordFile.name.toLowerCase().endsWith(".docx"))) {
      setErrors({ word: ["اختر ملف DOCX بحجم لا يتجاوز ٢٠ ميغابايت."] });
      setGlobalError("راجع ملف Word ثم حاول مرة أخرى.");
      return;
    }
    setSubmitting(true);
    setErrors({});
    setGlobalError(null);
    let persisted = savedId !== null;
    try {
      const result = initial || savedId !== null
        ? await updateSubjectIndex(
            initial?.id ?? savedId!,
            updateSubjectIndexPayload(values),
            routeContext.type,
          )
        : await createSubjectIndex(
            createSubjectIndexPayload(values, routeContext.type),
          );
      setSavedId(result.id);
      persisted = true;
      if (pdfFile) {
        const updated = await uploadSubjectIndexPdf(result.id, pdfFile, routeContext.type);
        setPdfUrl(updated.pdf_url);
        setPdfFile(null);
      } else if (pdfUrl && removePdf) {
        await deleteSubjectIndexPdf(result.id, routeContext.type);
        setPdfUrl(null);
        setRemovePdf(false);
      }
      if (wordFile) {
        const updated = await uploadSubjectIndexWord(result.id, wordFile, routeContext.type);
        setWordUrl(updated.word_url ?? null);
        setWordFile(null);
      } else if (wordUrl && removeWord) {
        await deleteSubjectIndexWord(result.id, routeContext.type);
        setWordUrl(null);
        setRemoveWord(false);
      }
      router.replace(
        `${routeContext.basePath}/${result.id}?notice=${editing ? "updated" : "created"}`,
      );
      router.refresh();
    } catch (reason) {
      if (reason && typeof reason === "object" && "fieldErrors" in reason) {
        const fieldErrors = (reason as { fieldErrors?: FieldErrors })
          .fieldErrors;
        if (fieldErrors) setErrors(fieldErrors);
      }
      setGlobalError(
        `${persisted && !initial ? "حُفظت بيانات الفهرس. راجع المرفقات وأعد محاولة حفظ الملف المتبقي. " : ""}${reason instanceof Error ? reason.message : "تعذر حفظ الفهرس."}`,
      );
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
        <Alert
          variant="error"
          title={`تعذر حفظ ${routeContext.type === "alpha_index" ? "الفهرس الألف بائي" : "الفهرس الموضوعي"}`}
        >
          {globalError}
        </Alert>
      )}
      <Card className={styles.formCard ?? ""}>
        <div className={styles.sectionHeading}>
          <h2>{editing ? "تعديل بيانات الفهرس" : "بيانات الفهرس الجديد"}</h2>
          <p>
            إحصاءات العناوين والمجلدات والأغلفة تُدار يدوياً ولا تتغير تلقائياً
            عند إدارة العناصر.
          </p>
        </div>
        <div className={styles.formGrid}>
          <Field label="الرقم *" error={errors.number}>
            <Input
              type="text"
              maxLength={64}
              placeholder="مثال: فقه-أ/1#ب"
              value={values.number}
              onChange={(event) => setField("number", event.target.value)}
            />
          </Field>
          <Field label="الرمز *" error={errors.code}>
            <Input
              value={values.code}
              maxLength={255}
              onChange={(event) => setField("code", event.target.value)}
            />
          </Field>
          <Field label="الموضوع *" error={errors.subject}>
            <Input
              value={values.subject}
              maxLength={255}
              onChange={(event) => setField("subject", event.target.value)}
            />
          </Field>
          <Field label="عدد العناوين" error={errors.title_count}>
            <Input
              type="number"
              min={0}
              step={1}
              value={values.title_count}
              onChange={(event) => setField("title_count", event.target.value)}
            />
          </Field>
          <Field label="عدد المجلدات" error={errors.volume_count}>
            <Input
              type="number"
              min={0}
              step={1}
              value={values.volume_count}
              onChange={(event) => setField("volume_count", event.target.value)}
            />
          </Field>
          <Field label="عدد الأغلفة" error={errors.cover_count}>
            <Input
              type="number"
              min={0}
              step={1}
              value={values.cover_count}
              onChange={(event) => setField("cover_count", event.target.value)}
            />
          </Field>
          <Field label="ملف الفهرس (PDF)" error={errors.pdf}>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                setPdfFile(file);
                if (file) setRemovePdf(false);
              }}
            />
          </Field>
          <Field label="ملف الفهرس (Word)" error={errors.word}>
            <input
              type="file"
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                setWordFile(file);
                if (file) setRemoveWord(false);
              }}
            />
          </Field>
        </div>
        {pdfUrl && (
          <div className={styles.pdfCurrent}>
            <a href={pdfUrl} target="_blank" rel="noopener noreferrer">عرض ملف الفهرس الحالي</a>
            <label>
              <input type="checkbox" checked={removePdf} disabled={Boolean(pdfFile)} onChange={(event) => setRemovePdf(event.target.checked)} />
              حذف الملف الحالي عند الحفظ
            </label>
          </div>
        )}
        {wordUrl && (
          <div className={styles.pdfCurrent}>
            <a href={wordUrl}>تنزيل ملف Word الحالي</a>
            <label>
              <input type="checkbox" checked={removeWord} disabled={Boolean(wordFile)} onChange={(event) => setRemoveWord(event.target.checked)} />
              حذف ملف Word عند الحفظ
            </label>
          </div>
        )}
      </Card>
      <div className={styles.actions}>
        <Link
          href={
            initial
              ? `${routeContext.basePath}/${initial.id}`
              : routeContext.basePath
          }
          className="ui-button ui-button--secondary ui-focus"
        >
          إلغاء
        </Link>
        <Button type="submit" loading={submitting} disabled={submitting}>
          {editing ? "حفظ التعديلات" : "إنشاء الفهرس"}
        </Button>
      </div>
    </form>
  );
}
