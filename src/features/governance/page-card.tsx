import { usePageSection } from "./client";
import Link from "next/link";
import type { GovernancePage } from "./contracts";
import styles from "./governance.module.css";

export function GovernancePageCard({
  page,
  busy,
  onRemove,
  onEditDetails,
}: {
  page: GovernancePage;
  busy: boolean;
  onRemove: (page: GovernancePage) => void;
  onEditDetails: (page: GovernancePage) => void;
}) {
  const { base } = usePageSection();
  const href = `${base}/pages/${page.id}`;
  return (
    <article className={styles.pageCard}>
      <div className={styles.cardTop}>
        <span className={styles.pageIcon} aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h4" />
          </svg>
        </span>
        <span
          className={`${styles.pageStatus} ${page.is_published ? styles.published : styles.draft}`}
        >
          {page.is_published ? "منشورة" : "مسودة"}
        </span>
      </div>
      <h2>{page.title}</h2>
      <p className={styles.cardDescription}>
        {page.description || "بدون وصف مختصر"}
      </p>
      <div className={styles.cardMeta}>
        <span>
          <b>{page.blocks.length}</b> عناصر محتوى
        </span>
        <code dir="ltr">/governance/{page.slug}</code>
      </div>
      <Link className={styles.managePage} href={`${href}#page-items`}>
        <span>إدارة محتوى الصفحة</span>
        <span aria-hidden="true">←</span>
      </Link>
      <div className={styles.cardFooter}>
        <button
          type="button"
          className={styles.editDetails}
          disabled={busy}
          aria-haspopup="dialog"
          onClick={() => onEditDetails(page)}
        >
          تعديل بيانات الصفحة
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onRemove(page)}
          aria-label={`حذف صفحة ${page.title}`}
        >
          حذف الصفحة
        </button>
      </div>
    </article>
  );
}
