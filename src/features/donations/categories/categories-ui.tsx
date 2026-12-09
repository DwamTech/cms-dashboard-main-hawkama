"use client";
import { withDisplayDigits } from "@/shared/lib/arabic-format";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  EmptyState,
  Input,
  Label,
} from "@/shared/components/ui";
import {
  categoryInputSchema,
  type Category,
  type CategoryPaginator,
} from "./categories.contracts";
import { CategoryClientError, categoryMutation } from "./categories.client";
import styles from "./categories.module.css";
const base = "/dashboard/donations/categories";
function deniedDestination(reason: unknown) {
  return reason instanceof CategoryClientError
    ? reason.status === 401
      ? "/login"
      : reason.status === 403
        ? "/dashboard/no-access"
        : null
    : null;
}
export function CategoryForm({
  initial,
  canView,
}: {
  initial?: Category;
  canView: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [active, setActive] = useState(initial?.is_active ?? true);
  const [pending, setPending] = useState(false);
  const locked = useRef(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const showError = (
    message: string,
    fields: Record<string, string[]> = {},
  ) => {
    setErrors(fields);
    setError(message);
    setSuccess(null);
    requestAnimationFrame(() => errorRef.current?.focus());
  };
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (locked.current) return;
    const parsed = categoryInputSchema.safeParse({
      name,
      slug,
      description: description === "" ? null : description,
      is_active: active,
    });
    if (!parsed.success) {
      showError("راجع الحقول الموضحة.", parsed.error.flatten().fieldErrors);
      return;
    }
    locked.current = true;
    setPending(true);
    setError(null);
    setErrors({});
    setSuccess(null);
    try {
      const saved = await categoryMutation(
        initial ? "PATCH" : "POST",
        initial?.id,
        parsed.data,
      );
      if (!saved) throw new CategoryClientError(502);
      setSuccess(
        `تم ${initial ? "حفظ" : "إنشاء"} التصنيف «${saved.name}» بنجاح.`,
      );
      setName(initial ? saved.name : "");
      setSlug(initial ? saved.slug : "");
      setDescription(initial ? (saved.description ?? "") : "");
      setActive(initial ? saved.is_active : true);
      router.refresh();
    } catch (reason) {
      const destination = deniedDestination(reason);
      if (destination) router.push(destination);
      showError(
        reason instanceof Error ? reason.message : "تعذر حفظ التصنيف.",
        reason instanceof CategoryClientError ? reason.fieldErrors : {},
      );
    } finally {
      locked.current = false;
      setPending(false);
    }
  }
  const fieldError = (field: string) =>
    errors[field]?.length ? (
      <span id={`category-${field}-error`} className={styles.fieldError}>
        {errors[field]!.join(" ")}
      </span>
    ) : null;
  return (
    <Card>
      <form
        dir="rtl"
        className={styles.form}
        onSubmit={submit}
        aria-label={initial ? "تعديل التصنيف" : "إضافة تصنيف"}
      >
        {error && (
          <div ref={errorRef} tabIndex={-1}>
            <Alert variant="error">{error}</Alert>
          </div>
        )}
        {success && <Alert>{success}</Alert>}
        <fieldset disabled={pending} className={styles.fields}>
          <div>
            <Label htmlFor="category-name">الاسم (مطلوب)</Label>
            <Input
              id="category-name"
              name="name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "category-name-error" : undefined}
            />
            {fieldError("name")}
          </div>
          <div>
            <Label htmlFor="category-slug">الاسم في الرابط (مطلوب)</Label>
            <Input
              id="category-slug"
              name="slug"
              required
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              aria-invalid={!!errors.slug}
              aria-describedby={errors.slug ? "category-slug-error" : undefined}
            />
            {fieldError("slug")}
          </div>
          <div>
            <Label htmlFor="category-description">الوصف</Label>
            <textarea
              id="category-description"
              name="description"
              className="ui-input ui-focus"
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              aria-invalid={!!errors.description}
              aria-describedby={
                errors.description ? "category-description-error" : undefined
              }
            />
            {fieldError("description")}
          </div>
          <Label className={styles.active ?? ""}>
            <Checkbox
              name="is_active"
              checked={active}
              onChange={(event) => setActive(event.target.checked)}
            />
            تصنيف نشط
          </Label>
          {fieldError("is_active")}
        </fieldset>
        <div className={styles.actions}>
          <Button type="submit" loading={pending}>
            {initial ? "حفظ التغييرات" : "إنشاء التصنيف"}
          </Button>
          {canView && (
            <Link
              href={base}
              className="ui-button ui-button--secondary ui-focus"
            >
              عرض التصنيفات
            </Link>
          )}
        </div>
      </form>
    </Card>
  );
}
export function CategoryList({
  paginator,
  canManage,
}: {
  paginator: CategoryPaginator;
  canManage: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Category | null>(null);
  const [confirmedDeletions, setConfirmedDeletions] = useState<
    ReadonlySet<number>
  >(() => new Set());
  const [pending, setPending] = useState(false);
  const locked = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  async function remove() {
    if (!selected || !canManage || locked.current) return;
    locked.current = true;
    setPending(true);
    setError(null);
    setSuccess(null);
    try {
      await categoryMutation("DELETE", selected.id);
      // Apply only the acknowledged deletion; the server refresh still obtains
      // authoritative rows/pagination and may finish after the success message.
      setConfirmedDeletions((current) => new Set([...current, selected.id]));
      setSelected(null);
      setSuccess("تم حذف التصنيف بنجاح.");
      router.refresh();
    } catch (reason) {
      const destination = deniedDestination(reason);
      if (destination) router.push(destination);
      setError(reason instanceof Error ? reason.message : "تعذر حذف التصنيف.");
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      locked.current = false;
      setPending(false);
    }
  }
  const { current_page, last_page, per_page } = paginator;
  const data = paginator.data.filter(
    (category) => !confirmedDeletions.has(category.id),
  );
  return (
    <section className={styles.stack} dir="rtl">
      {canManage && (
        <Link
          href={`${base}/new`}
          className="ui-button ui-button--primary ui-focus"
        >
          إضافة تصنيف
        </Link>
      )}
      {success && <Alert>{success}</Alert>}
      {data.length === 0 ? (
        <EmptyState title="لا توجد تصنيفات في هذه الصفحة" />
      ) : (
        <Card>
          <div className="ui-responsive-table-wrap">
            <table className={`${styles.table} ui-responsive-table`}>
              <caption>تصنيفات مشاريع التبرعات</caption>
              <thead>
                <tr>
                  {[
                    "الاسم",
                    "الاسم في الرابط",
                    "الوصف",
                    "الحالة",
                    ...(canManage ? ["الإجراءات"] : []),
                  ].map((label) => (
                    <th scope="col" key={label}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((category) => (
                  <tr key={category.id}>
                    <td data-label="الاسم">{category.name}</td>
                    <td data-label="الاسم في الرابط">
                      <bdi>{category.slug}</bdi>
                    </td>
                    <td data-label="الوصف">{category.description ?? "—"}</td>
                    <td data-label="الحالة">
                      <Badge
                        className={styles.status ?? ""}
                        variant={category.is_active ? "success" : "default"}
                      >
                        {category.is_active ? "نشط" : "غير نشط"}
                      </Badge>
                    </td>
                    {canManage && (
                      <td data-label="الإجراءات">
                        <div className={styles.actions}>
                          <Link
                            href={`${base}/${category.id}/edit`}
                            className="ui-button ui-button--secondary ui-focus"
                          >
                            تعديل
                          </Link>
                          <Button
                            variant="danger"
                            onClick={() => {
                              setSelected(category);
                              setError(null);
                            }}
                          >
                            حذف
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <nav aria-label="صفحات التصنيفات" className={styles.actions}>
        {current_page > 1 && (
          <Link
            className="ui-button ui-button--secondary ui-focus"
            href={`${base}?page=${current_page - 1}&per_page=${per_page}`}
          >
            السابق
          </Link>
        )}
        <span aria-current="page">
          الصفحة {current_page.toLocaleString(withDisplayDigits("ar-EG"))} من{" "}
          {last_page.toLocaleString(withDisplayDigits("ar-EG"))}
        </span>
        {current_page < last_page && (
          <Link
            className="ui-button ui-button--secondary ui-focus"
            href={`${base}?page=${current_page + 1}&per_page=${per_page}`}
          >
            التالي
          </Link>
        )}
      </nav>
      <Dialog
        open={selected !== null}
        title="تأكيد حذف التصنيف"
        dismissible={!pending}
        onOpenChange={(open) => {
          if (!open && !locked.current) {
            setSelected(null);
            setError(null);
          }
        }}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => setSelected(null)}
            >
              إلغاء
            </Button>
            <Button variant="danger" loading={pending} onClick={remove}>
              تأكيد الحذف
            </Button>
          </>
        }
      >
        <p>
          هل تريد حذف التصنيف «{selected?.name}»؟ قد يتعذر التراجع عن هذا
          الإجراء.
        </p>
        <p>إذا كان التصنيف مرتبطاً بمشاريع سيرفض الخادم الحذف.</p>
        {error && (
          <div ref={errorRef} tabIndex={-1}>
            <Alert variant="error">{error}</Alert>
          </div>
        )}
      </Dialog>
    </section>
  );
}
