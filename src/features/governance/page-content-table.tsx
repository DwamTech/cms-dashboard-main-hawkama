import { mediaPreviewUrl } from "@/features/publication-media/preview-url";
import type { ContentBlock } from "./contracts";
import { contentTypeLabels } from "./contracts";
import styles from "./governance.module.css";

export function isBlockComplete(block: ContentBlock): boolean {
  if (block.type === "section-heading") return Boolean(block.title?.trim());
  if (block.type === "article") return Boolean(block.body?.trim());
  try {
    return ["https:", "http:"].includes(new URL(block.url || "").protocol);
  } catch {
    return false;
  }
}

type Props = {
  blocks: ContentBlock[];
  active: number | null;
  onEdit: (index: number) => void;
  onMove: (index: number, direction: number) => void;
  onRemove: (index: number) => void;
};
export function PageContentTable({
  blocks,
  active,
  onEdit,
  onMove,
  onRemove,
}: Props) {
  return (
    <div
      id="page-items"
      tabIndex={-1}
      className={`${styles.tableWrap} ui-responsive-table-wrap`}
    >
      <table className={`${styles.contentTable} ui-responsive-table`}>
        <caption className="sr-only">
          عناصر محتوى الصفحة مرتبة حسب ظهورها في الموقع
        </caption>
        <thead>
          <tr>
            <th scope="col">الترتيب</th>
            <th scope="col">العنصر</th>
            <th scope="col">النوع</th>
            <th scope="col">البيانات</th>
            <th scope="col">الإجراءات</th>
          </tr>
        </thead>
        <tbody>
          {blocks.length ? (
            blocks.map((block, index) => (
              <tr
                key={index}
                className={active === index ? styles.activeRow : undefined}
              >
                <td data-label="الترتيب">
                  <span className={styles.rowNumber}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </td>
                <td data-label="العنصر">
                  <strong className={styles.rowTitle}>
                    {block.title?.trim() ||
                      `${contentTypeLabels[block.type]} بدون عنوان`}
                  </strong>
                  <p className={styles.rowSummary}>
                    {block.type === "section-heading"
                      ? "عنوان فاصل داخل الصفحة"
                      : block.type === "article"
                      ? block.body?.replace(/<[^>]*>/g, "").slice(0, 90) ||
                        "لم يُضف نص بعد"
                      : block.caption ||
                        (block.url
                          ? "ملف أو رابط مرفق"
                          : "لم يُضف ملف أو رابط بعد")}
                  </p>
                  {block.type !== "article" && block.type !== "section-heading" && isBlockComplete(block) && (
                    <a
                      className={styles.attachmentLink}
                      href={mediaPreviewUrl(block.url!)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`فتح مرفق العنصر ${index + 1}`}
                    >
                      {block.type === "video" ? "فتح الفيديو" : "عرض المرفق"}
                      <span aria-hidden="true"> ↗</span>
                    </a>
                  )}
                </td>
                <td data-label="النوع">
                  <span className={styles.typeTag}>
                    {contentTypeLabels[block.type]}
                  </span>
                </td>
                <td data-label="البيانات">
                  <span
                    className={
                      isBlockComplete(block)
                        ? styles.complete
                        : styles.incomplete
                    }
                  >
                    {isBlockComplete(block) ? "مكتملة" : "تحتاج استكمالًا"}
                  </span>
                </td>
                <td data-label="الإجراءات">
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      onClick={() => onEdit(index)}
                      aria-label={`تعديل العنصر ${index + 1}`}
                    >
                      تعديل
                    </button>
                    <button
                      type="button"
                      onClick={() => onMove(index, -1)}
                      disabled={index === 0}
                      aria-label={`نقل العنصر ${index + 1} لأعلى`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => onMove(index, 1)}
                      disabled={index === blocks.length - 1}
                      aria-label={`نقل العنصر ${index + 1} لأسفل`}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className={styles.danger}
                      onClick={() => onRemove(index)}
                      aria-label={`حذف العنصر ${index + 1}`}
                    >
                      حذف
                    </button>
                  </div>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={5}
                data-label="المحتوى"
                className={styles.tableEmpty}
              >
                لا توجد عناصر بعد. أضف أول عنصر باستخدام الخيارات أعلاه.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
