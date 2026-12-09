"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { LibraryIndexSubmission } from "../domain/library-indexes.contracts";
import { Alert, Button, Card } from "@/shared/components/ui";
import styles from "./library-indexes.module.css";
import { WordModeSelect } from "./word-mode-select";

export function GoldenVisitWordForm({
  item,
  onSaved,
}: {
  item?: LibraryIndexSubmission;
  onSaved?: (item: LibraryIndexSubmission) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wordFile, setWordFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const initialMode = item?.word_image_url
    ? item.visitor_comment
      ? "both"
      : "image"
    : "text";
  const [wordMode, setWordMode] = useState<"text" | "image" | "both">(
    initialMode,
  );
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const body = new FormData(event.currentTarget);
    if (wordMode === "image") body.set("visitor_comment", "");
    if (wordMode === "text") body.delete("word_image");
    const text = String(body.get("visitor_comment") ?? "").trim();
    if (
      (wordMode !== "image" && !text) ||
      (wordMode !== "text" &&
        !wordFile &&
        !(item?.word_image_url && !removeImage))
    ) {
      setError("أدخل نص كلمة الزائر أو ارفع صورة للكلمة.");
      return;
    }
    for (const field of ["image", "word_image"]) {
      const file = body.get(field);
      if (file instanceof File && file.size === 0) body.delete(field);
      else if (
        file instanceof File &&
        (file.size > 8 * 1024 * 1024 ||
          !["image/jpeg", "image/png", "image/webp"].includes(file.type))
      ) {
        setError("الصور المسموحة JPG وPNG وWebP بحد أقصى 8 ميجابايت لكل صورة.");
        return;
      }
    }
    body.set(
      "remove_word_image",
      wordMode === "text" || removeImage ? "1" : "0",
    );
    setBusy(true);
    try {
      const response = await fetch(
        `/api/library-indexes/submissions/golden_visit${item ? `/${item.id}/word` : ""}`,
        { method: "POST", credentials: "same-origin", body },
      );
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        const errors = payload.error?.fieldErrors as
          Record<string, string[]> | undefined;
        setError(
          errors
            ? Object.values(errors).flat().join(" ")
            : response.status === 403
              ? "لا تملك صلاحية حفظ هذا السجل."
              : "تعذر حفظ الكلمة. راجع البيانات وحاول مرة أخرى.",
        );
        return;
      }
      if (item) {
        onSaved?.(payload.data);
        setOpen(false);
        setWordFile(null);
        setPreview(null);
        setRemoveImage(false);
        router.refresh();
      } else {
        router.push(
          `/dashboard/library-indexes/golden_visit/${payload.data.id}`,
        );
        router.refresh();
      }
    } catch {
      setError("تعذر الاتصال بالخدمة. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className={styles.wordEditor ?? ""}>
      <div className={styles.wordEditorHeader}>
        <div>
          <h2>{item ? "إدارة كلمة الزائر" : "إضافة كلمة إلى السجل الذهبي"}</h2>
          <p>
            {item
              ? "عدّل بيانات الزائر والكلمة كنص أو صورة أو الاثنين."
              : "أضف كلمة زائر بنفسك؛ تُنشر الكلمة الجديدة في الموقع بمجرد حفظها."}
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setOpen(!open);
            setError("");
            setWordFile(null);
            setPreview(null);
            setRemoveImage(false);
            setWordMode(initialMode);
          }}
          disabled={busy}
        >
          {open ? "إغلاق النموذج" : item ? "تعديل الكلمة" : "إضافة كلمة زائر"}
        </Button>
      </div>
      {open && (
        <form onSubmit={submit} className={styles.wordEditorForm}>
          <fieldset disabled={busy}>
            <div className={styles.wordEditorFields}>
              <label>
                اسم الزائر
                <input
                  className="ui-input"
                  name="name"
                  required
                  minLength={2}
                  maxLength={180}
                  defaultValue={item?.name ?? ""}
                />
              </label>
              <label>
                تاريخ الزيارة
                <input
                  className="ui-input"
                  type="date"
                  name="visit_date"
                  defaultValue={item?.visit_date?.slice(0, 10) ?? ""}
                />
              </label>
            </div>
            <WordModeSelect
              value={wordMode}
              disabled={busy}
              onChange={(value) => {
                setWordMode(value);
                setWordFile(null);
                setPreview(null);
                setRemoveImage(false);
                setError("");
              }}
            />
            {wordMode !== "image" && (
              <label>
                نص كلمة الزائر
                <textarea
                  className="ui-input"
                  name="visitor_comment"
                  rows={6}
                  required
                  maxLength={10000}
                  defaultValue={item?.visitor_comment ?? ""}
                  placeholder="اكتب الكلمة هنا، أو ارفع صورتها بالأسفل"
                />
              </label>
            )}
            {wordMode !== "text" && (
              <label>
                صورة كلمة الزائر
                <input
                  type="file"
                  name="word_image"
                  key={wordMode}
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setWordFile(file);
                    setPreview(file ? URL.createObjectURL(file) : null);
                    setRemoveImage(false);
                  }}
                />
              </label>
            )}
            {wordMode !== "text" && (
              <p className={styles.wordEditorHint}>
                صورة الكلمة المكتوبة أو الممسوحة ضوئيًا — JPG أو PNG أو WebP،
                حتى 8 ميجابايت.
              </p>
            )}
            {wordMode !== "text" &&
              (preview || (item?.word_image_url && !removeImage)) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  className={styles.wordImage}
                  src={preview ?? item?.word_image_url ?? ""}
                  alt="معاينة صورة كلمة الزائر"
                />
              )}
            {wordMode !== "text" && item?.word_image_url && !wordFile && (
              <label className={styles.wordEditorCheckbox}>
                <input
                  type="checkbox"
                  checked={removeImage}
                  onChange={(event) => setRemoveImage(event.target.checked)}
                />
                حذف صورة الكلمة الحالية
              </label>
            )}
            <label>
              صورة الزائر
              <input
                type="file"
                name="image"
                accept="image/jpeg,image/png,image/webp"
              />
            </label>
            <p className={styles.wordEditorHint}>
              صورة شخصية للزائر، مستقلة عن صورة الكلمة — حتى 8 ميجابايت.
            </p>
            {item?.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className={styles.wordImage}
                src={item.image_url}
                alt={`صورة الزائر ${item.name}`}
              />
            )}
            {item && (
              <p className={styles.wordEditorHint}>
                تبقى حالة مراجعة السجل كما هي بعد التعديل.
              </p>
            )}
            {error && (
              <Alert variant="error" title="تعذر الحفظ">
                {error}
              </Alert>
            )}
            <Button type="submit" disabled={busy}>
              {busy
                ? "جارٍ الحفظ..."
                : item
                  ? "حفظ التعديلات"
                  : "حفظ ونشر الكلمة"}
            </Button>
          </fieldset>
        </form>
      )}
    </Card>
  );
}
