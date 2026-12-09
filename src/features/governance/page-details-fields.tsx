import { useEffect, useState } from "react";
import { usePageSection } from "./client";
import { useTouristMecca } from "@/features/website/deployment-context";
import type { GovernancePage, PageValues } from "./contracts";
import { slugFromPageTitle } from "./page-slug";
import styles from "./governance.module.css";
export type PageDetails = Pick<
  PageValues,
  "title" | "slug" | "description" | "sort_order" | "is_published" | "is_section" | "parent_id"
>;
export function PageDetailsFields({
  values,
  onChange,
  pageId,
}: {
  pageId?: number;
  values: PageDetails;
  onChange: (next: Partial<PageDetails>) => void;
}) {
  const [originalSlug] = useState(values.slug);
  const [customSlug, setCustomSlug] = useState(false);
  const { section, api } = usePageSection();
  const tourist = useTouristMecca();
  const englishSlug = tourist && section === "governance";
  const generateSlug = pageId === undefined && section === "governance";
  const [sections, setSections] = useState<GovernancePage[]>([]);
  useEffect(() => {
    if (!tourist || section !== "governance") return;
    let active = true;
    api<GovernancePage[]>().then(items => { if (active) setSections(items.filter(item => item.is_section && item.id !== pageId)); }).catch(() => { if (active) setSections([]); });
    return () => { active = false; };
  }, [api, pageId, section, tourist]);
  return (
    <div className={styles.detailsFields}>
      <div className={styles.fields}>
        <label className={styles.field}>
          عنوان الصفحة
          <input
            required
            maxLength={255}
            value={values.title}
            onChange={(event) => {
              const title = event.target.value;
              onChange(
                generateSlug && !customSlug
                  ? { title, slug: slugFromPageTitle(title, englishSlug) }
                  : { title },
              );
            }}
          />
        </label>
        <label className={styles.field}>
          {englishSlug ? "الرابط المختصر (بالإنجليزية فقط)" : "الرابط المختصر"}
          <input
            required
            dir="ltr"
            maxLength={180}
            placeholder={generateSlug && !englishSlug ? "مثال: مجلس-الإدارة" : "board-of-directors"}
            value={values.slug}
            onChange={(event) => {
              const raw = event.target.value;
              const slug = englishSlug ? raw.toLowerCase().replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-+/, "") : raw;
              const pattern = englishSlug
                ? /^[a-z0-9]+(?:-[a-z0-9]+)*$/
                : /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u;
              const valid = !slug || slug === originalSlug || pattern.test(slug);
              const invalidMessage = englishSlug
                ? "استخدم الحروف الإنجليزية والأرقام والشرطات فقط، دون أحرف عربية."
                : "استخدم الحروف والأرقام وافصل الكلمات بشرطة.";
              event.target.setCustomValidity(valid ? "" : invalidMessage);
              if (generateSlug) setCustomSlug(Boolean(slug));
              onChange({ slug });
            }}
            onBlur={(event) => {
              if (generateSlug && !event.target.value) {
                onChange({ slug: slugFromPageTitle(values.title, englishSlug) });
              } else if (englishSlug) {
                const slug = event.target.value.replace(/-+$/, "");
                event.target.setCustomValidity(slug === originalSlug || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? "" : "استخدم الحروف الإنجليزية والأرقام والشرطات فقط، دون أحرف عربية.");
                onChange({ slug });
              }
            }}
          />
          {englishSlug && values.slug !== originalSlug && /[^a-zA-Z0-9\s-]/.test(values.slug) && <small role="alert">استخدم الحروف الإنجليزية والأرقام والشرطات فقط، دون أحرف عربية.</small>}
          <small className={styles.muted}>
            {generateSlug
              ? englishSlug
                ? "يُنشأ تلقائيًا بحروف إنجليزية ويمكنك تعديله."
                : "يُنشأ تلقائيًا من عنوان الصفحة ويمكنك تعديله."
              : englishSlug
                ? "English letters, numbers and hyphens only"
                : "حروف وأرقام، وافصل الكلمات بشرطة -"}
          </small>
        </label>
      </div>
      {tourist && section === "governance" && <div className={styles.fields}>
        <label className={styles.field}>نوع العنصر<select value={values.is_section ? "section" : "page"} onChange={event => onChange({ is_section: event.target.value === "section", parent_id: null })}><option value="page">صفحة عادية</option><option value="section">قسم تجميعي</option></select></label>
        {!values.is_section && <label className={styles.field}>القسم الرئيسي<select value={values.parent_id ?? ""} onChange={event => onChange({ parent_id: event.target.value ? Number(event.target.value) : null })}><option value="">بدون قسم</option>{sections.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
      </div>}
      <label className={styles.field}>
        وصف مختصر
        <textarea
          maxLength={2000}
          value={values.description ?? ""}
          onChange={(event) => onChange({ description: event.target.value })}
        />
      </label>
      <div className={styles.fields}>
        <label className={styles.field}>
          ترتيب الظهور
          <input
            type="number"
            min={0}
            max={100000}
            placeholder="تلقائي — بعد الصفحات الموجودة"
            value={values.sort_order ?? ""}
            onChange={(event) =>
              onChange({
                sort_order:
                  event.target.value === "" ? null : Number(event.target.value),
              })
            }
          />
        </label>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={values.is_published}
            onChange={(event) =>
              onChange({ is_published: event.target.checked })
            }
          />
          نشر الصفحة في الموقع
        </label>
      </div>
    </div>
  );
}
