"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Card,
  Input,
  Label,
  Select,
} from "@/shared/components/ui";
import type { Category } from "../categories/categories.contracts";
import { cairoInstant, cairoWall } from "./projects.time";
import {
  projectWriteSchema,
  targetMajor,
  type ProjectCreate,
  type ProjectDetail,
  type ProjectCreated,
  type ProjectPatch,
} from "./projects.contracts";
import { ProjectClientError, projectRequest } from "./projects.client";
import {
  focusProjectField,
  projectFields,
  projectIssues,
  type ProjectField,
} from "./project-validation";
import styles from "../categories/categories.module.css";
type Catalog = { allowed: boolean; available: boolean; items: Category[] };
export function ProjectForm({
  initial,
  currency,
  canView,
  catalog,
}: {
  initial?: ProjectDetail;
  currency: string | undefined;
  canView: boolean;
  catalog: Catalog;
}) {
  const router = useRouter(),
    locked = useRef(false),
    errorRef = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState(false),
    [attention, setAttention] = useState<ProjectField | null>(null),
    [errors, setErrors] = useState<Record<string, string[]>>({}),
    [error, setError] = useState<string | null>(null),
    [saved, setSaved] = useState<ProjectDetail | ProjectCreated | null>(null);
  const baseline = useRef<ProjectDetail | ProjectCreated | undefined>(initial);
  useEffect(() => {
    function navigateToField() {
      const field = (Object.keys(projectFields) as ProjectField[]).find(
        (key) => "#" + projectFields[key].id === window.location.hash,
      );
      if (!field) return;
      setAttention(field);
      requestAnimationFrame(() => focusProjectField(field));
    }
    navigateToField();
    window.addEventListener("hashchange", navigateToField);
    return () => window.removeEventListener("hashchange", navigateToField);
  }, []);
  const [fields, setFields] = useState({
    reference: initial?.reference ?? "",
    title: initial?.title ?? "",
    short_description: initial?.short_description ?? "",
    description: initial?.description ?? "",
    country_code: initial?.country_code ?? "",
    beneficiary_count:
      initial?.beneficiary_count == null
        ? ""
        : String(initial.beneficiary_count),
    target_amount: initial
      ? targetMajor(initial.target_amount_minor, initial.currency)
      : "",
    category: initial?.category.id == null ? "" : String(initial.category.id),
    start: cairoWall(initial?.acceptance_starts_at ?? null),
    end: cairoWall(initial?.acceptance_ends_at ?? null),
  });
  const change = (key: keyof typeof fields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
    setSaved(null);
  };
  const setFailure = (
    message: string,
    fieldErrors: Record<string, string[]> = {},
  ) => {
    setError(message);
    const issues = projectIssues(fieldErrors, initial);
    const translated: Record<string, string[]> = {};
    for (const issue of issues)
      if (issue.field) (translated[issue.field] ??= []).push(issue.message);
    setErrors(translated);
    requestAnimationFrame(() => {
      const first = issues.find(
        (issue) => issue.field && focusProjectField(issue.field),
      );
      if (!first) {
        errorRef.current?.focus();
        errorRef.current?.scrollIntoView({ block: "center" });
      }
    });
  };
  const targetAllowed =
    !!currency && (!initial || currency === initial.currency);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (locked.current) return;
    if (!initial && !currency) {
      setFailure("لم يتم تأكيد عملة المشاريع. إنشاء المشاريع غير متاح حالياً.");
      return;
    }
    const previous = baseline.current;
    const body: ProjectPatch & { reference?: string } = {
      title: fields.title,
      short_description: fields.short_description || null,
      description: fields.description || null,
      country_code: fields.country_code || null,
      beneficiary_count:
        fields.beneficiary_count === ""
          ? null
          : Number(fields.beneficiary_count),
    };
    if (!initial) body.reference = fields.reference;
    if (
      !initial ||
      (targetAllowed &&
        fields.target_amount !==
          targetMajor(previous!.target_amount_minor, previous!.currency))
    )
      body.target_amount = fields.target_amount;
    if (
      catalog.allowed &&
      catalog.available &&
      (!initial ||
        fields.category !==
          (previous?.category.id == null ? "" : String(previous.category.id)))
    )
      body.donation_project_category_id =
        fields.category === "" ? null : Number(fields.category);
    if (
      !initial ||
      fields.start !== cairoWall(previous?.acceptance_starts_at ?? null) ||
      fields.end !== cairoWall(previous?.acceptance_ends_at ?? null)
    ) {
      let dateField: ProjectField = "acceptance_starts_at";
      try {
        body.acceptance_starts_at =
          previous && fields.start === cairoWall(previous.acceptance_starts_at)
            ? previous.acceptance_starts_at
            : cairoInstant(fields.start);
        dateField = "acceptance_ends_at";
        body.acceptance_ends_at =
          previous && fields.end === cairoWall(previous.acceptance_ends_at)
            ? previous.acceptance_ends_at
            : cairoInstant(fields.end);
      } catch (reason) {
        setFailure((reason as Error).message, {
          [dateField]: [(reason as Error).message],
        });
        return;
      }
    }
    const parsed = projectWriteSchema(currency, !initial).safeParse(body);
    if (!parsed.success) {
      setFailure("راجع الحقول الموضحة.", parsed.error.flatten().fieldErrors);
      return;
    }
    locked.current = true;
    setPending(true);
    setError(null);
    setErrors({});
    setSaved(null);
    try {
      const result = initial
        ? await projectRequest("PATCH", initial.id, parsed.data)
        : await projectRequest("POST", undefined, parsed.data as ProjectCreate);
      setSaved(result);
      baseline.current = result;
      setFields({
        reference: result.reference,
        title: result.title,
        short_description: result.short_description ?? "",
        description: result.description ?? "",
        country_code: result.country_code ?? "",
        beneficiary_count:
          result.beneficiary_count == null
            ? ""
            : String(result.beneficiary_count),
        target_amount: targetMajor(result.target_amount_minor, result.currency),
        category: result.category.id == null ? "" : String(result.category.id),
        start: cairoWall(result.acceptance_starts_at),
        end: cairoWall(result.acceptance_ends_at),
      });
      router.refresh();
    } catch (reason) {
      if (
        reason instanceof ProjectClientError &&
        (reason.status === 401 || reason.status === 403)
      )
        router.push(reason.status === 401 ? "/login" : "/dashboard/no-access");
      setFailure(
        (reason as Error).message,
        reason instanceof ProjectClientError ? reason.fieldErrors : {},
      );
    } finally {
      locked.current = false;
      setPending(false);
    }
  }
  const fieldError = (key: string) =>
    errors[key]?.length ? (
      <span className={styles.fieldError} id={`project-${key}-error`}>
        {errors[key]!.join(" ")}
      </span>
    ) : null;
  const input = (
    key:
      | "reference"
      | "title"
      | "country_code"
      | "beneficiary_count"
      | "target_amount",
    label: string,
    required = false,
  ) => (
    <div>
      <Label htmlFor={`project-${key}`}>
        {label}
        {required ? " (مطلوب)" : ""}
      </Label>
      <Input
        id={`project-${key}`}
        name={key}
        value={fields[key]}
        required={required}
        readOnly={key === "reference" && !!initial}
        disabled={key === "target_amount" && !targetAllowed}
        inputMode={
          key === "target_amount"
            ? "decimal"
            : key === "beneficiary_count"
              ? "numeric"
              : "text"
        }
        onChange={(event) => change(key, event.target.value)}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `project-${key}-error` : undefined}
      />
      {fieldError(key)}
    </div>
  );
  const activeCategories = catalog.items.filter((item) => item.is_active);
  const current = initial?.category;
  return (
    <Card>
      <form
        className={styles.form}
        noValidate
        dir="rtl"
        aria-label={initial ? "تعديل المشروع" : "إنشاء مشروع"}
        onSubmit={submit}
      >
        {!currency && (
          <Alert>
            لم يتم تأكيد عملة المشاريع. إنشاء المشاريع وتعديل المبلغ المستهدف
            غير متاحين حالياً.
          </Alert>
        )}
        {currency && initial && !targetAllowed && (
          <Alert>
            عملة المشروع تختلف عن العملة المعتمدة حالياً. تعديل المبلغ غير متاح.
          </Alert>
        )}
        {error && (
          <div
            ref={errorRef}
            tabIndex={-1}
            className={styles.validationSummary}
          >
            <Alert variant="error">
              <strong>لم يتم حفظ التغييرات</strong>
              <p>{error}</p>
              {Object.entries(errors).length > 0 && (
                <ul>
                  {Object.entries(errors).map(([key, messages]) => (
                    <li key={key}>
                      <button
                        type="button"
                        className={styles.fieldJump}
                        onClick={() => focusProjectField(key as ProjectField)}
                      >
                        {projectFields[key as ProjectField].label}:{" "}
                        {messages.join(" ")} ←
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Alert>
          </div>
        )}
        {attention && (
          <div className={styles.fieldAttention} role="status">
            راجع حقل «{projectFields[attention].label}» المحدد أدناه، ثم احفظ
            التغييرات وارجع إلى تفاصيل المشروع لإعادة محاولة الإجراء.
          </div>
        )}
        {saved && (
          <Alert>
            تم {initial ? "حفظ" : "إنشاء"} المشروع «{saved.title}» بنجاح.{" "}
            {canView && (
              <Link href={`/dashboard/donations/projects/${saved.id}`}>
                عرض المشروع
              </Link>
            )}
          </Alert>
        )}
        <fieldset
          className={styles.fields}
          disabled={pending || (!initial && (!currency || !!saved))}
        >
          {input("reference", "مرجع المشروع", !initial)}
          {input("title", "عنوان المشروع", true)}
          <div>
            <Label htmlFor="project-short_description">
              الوصف المختصر (حتى 255 حرفاً)
            </Label>
            <Input
              id="project-short_description"
              name="short_description"
              value={fields.short_description}
              onChange={(event) =>
                change("short_description", event.target.value)
              }
              aria-invalid={!!errors.short_description}
              aria-describedby={
                errors.short_description
                  ? "project-short_description-error"
                  : undefined
              }
            />
            {fieldError("short_description")}
          </div>
          <div>
            <Label htmlFor="project-description">الوصف الكامل</Label>
            <textarea
              className="ui-input ui-focus"
              id="project-description"
              name="description"
              rows={5}
              value={fields.description}
              onChange={(event) => change("description", event.target.value)}
              aria-invalid={!!errors.description}
              aria-describedby={
                errors.description ? "project-description-error" : undefined
              }
            />
            {fieldError("description")}
          </div>
          {input("country_code", "رمز الدولة ISO (مثل EG أو SA)")}
          {input("beneficiary_count", "عدد المستفيدين")}
          {catalog.allowed && catalog.available ? (
            <div>
              <Label htmlFor="project-category">التصنيف</Label>
              <Select
                id="project-category"
                name="donation_project_category_id"
                value={fields.category}
                onValueChange={(value) => change("category", value)}
                options={[
                  { value: "", label: "بدون تصنيف" },
                  ...(current?.id != null &&
                  !activeCategories.some((item) => item.id === current.id)
                    ? [
                        {
                          value: String(current.id),
                          label: `${current.name ?? "التصنيف الحالي"} (تعيين سابق غير متاح للاختيار الجديد)`,
                          disabled: true,
                        },
                      ]
                    : []),
                  ...activeCategories.map((item) => ({
                    value: String(item.id),
                    label: item.name,
                  })),
                ]}
                aria-invalid={!!errors.donation_project_category_id}
                {...(errors.donation_project_category_id
                  ? {
                      "aria-describedby":
                        "project-donation_project_category_id-error",
                    }
                  : {})}
              />
              {fieldError("donation_project_category_id")}
            </div>
          ) : (
            <Alert>
              {catalog.allowed
                ? "تعذر تحميل قائمة التصنيفات كاملة. لن يتم تغيير التصنيف الحالي."
                : "لا تتوفر صلاحية اختيار التصنيفات. لن يتم تغيير التصنيف الحالي."}
              {initial?.category.name
                ? ` التصنيف الحالي: ${initial.category.name}`
                : ""}
            </Alert>
          )}
          {input(
            "target_amount",
            `المبلغ المستهدف (${initial?.currency ?? currency ?? "عملة غير مؤكدة"})`,
            !initial,
          )}
          <p>
            المبلغ بوحدات العملة الرئيسية. العملة يحددها الخادم؛ تغيير الهدف
            يخضع لقيود النشاط المالي.
          </p>
          <div>
            <Label htmlFor="project-start">
              بداية قبول التبرعات (بتوقيت القاهرة)
            </Label>
            <Input
              id="project-start"
              name="acceptance_starts_at"
              type="datetime-local"
              step="1"
              value={fields.start}
              onChange={(event) => change("start", event.target.value)}
              aria-invalid={!!errors.acceptance_starts_at}
              aria-describedby={
                errors.acceptance_starts_at
                  ? "project-acceptance_starts_at-error"
                  : undefined
              }
            />
            {fieldError("acceptance_starts_at")}
          </div>
          <div>
            <Label htmlFor="project-end">
              نهاية قبول التبرعات (بتوقيت القاهرة)
            </Label>
            <Input
              id="project-end"
              name="acceptance_ends_at"
              type="datetime-local"
              step="1"
              value={fields.end}
              onChange={(event) => change("end", event.target.value)}
              aria-invalid={!!errors.acceptance_ends_at}
              aria-describedby={
                errors.acceptance_ends_at
                  ? "project-acceptance_ends_at-error"
                  : undefined
              }
            />
            {fieldError("acceptance_ends_at")}
          </div>
        </fieldset>
        <div className={styles.actions}>
          <Button
            type="submit"
            loading={pending}
            disabled={!initial && (!currency || !!saved)}
          >
            {initial ? "حفظ التغييرات" : "إنشاء المشروع"}
          </Button>
          {canView && (
            <Link
              className="ui-button ui-button--secondary ui-focus"
              href="/dashboard/donations/projects"
            >
              عرض المشاريع
            </Link>
          )}
        </div>
      </form>
    </Card>
  );
}
