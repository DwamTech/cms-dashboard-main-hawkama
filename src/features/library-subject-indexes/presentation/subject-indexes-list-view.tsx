"use client";

import Link from "next/link";
import { useState } from "react";

import { Button, Dialog, EmptyState } from "@/shared/components/ui";
import { formatArabicNumber, toArabicDigits } from "@/shared/lib/arabic-format";
import { deleteSubjectIndex } from "../application/subject-indexes.client";
import type {
  ResourcePagination,
  SubjectIndex,
  SubjectIndexesQuery,
} from "../domain/subject-indexes.contracts";
import { subjectIndexesListHref } from "../infrastructure/subject-indexes.query";
import { formatSubjectIndexDate } from "./subject-indexes.presentation";
import styles from "./subject-indexes.module.css";
import detail from "./subject-index-detail.module.css";
import list from "./subject-index-list.module.css";

export function SubjectIndexesListView({
  paginator,
  query,
  notice,
}: {
  paginator: ResourcePagination<SubjectIndex>;
  query: SubjectIndexesQuery;
  notice?: "deleted" | undefined;
}) {
  const [deleteTarget, setDeleteTarget] = useState<SubjectIndex | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasSearch = Boolean(query.search);
  const basePath =
    query.type === "alpha_index"
      ? "/dashboard/library-alpha-indexes"
      : "/dashboard/library-subject-indexes";
  const isAlpha = query.type === "alpha_index";
  const indexLabel = isAlpha ? "الفهرس الألف بائي" : "الفهرس الموضوعي";

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteSubjectIndex(deleteTarget.id, query.type);
      const page =
        paginator.data.length === 1 && paginator.meta.current_page > 1
          ? paginator.meta.current_page - 1
          : paginator.meta.current_page;
      window.location.assign(
        `${subjectIndexesListHref(query, { page })}${subjectIndexesListHref(query, { page }).includes("?") ? "&" : "?"}notice=deleted`,
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر حذف الفهرس.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className={detail.workspace} dir="rtl">
      <header className={detail.hero}>
        <div className={detail.identity}>
          <div className={detail.badges}>
            <span className={detail.typeBadge}>المكتبة البكرية</span>
            <span className={detail.numberBadge}>إدارة الفهارس</span>
          </div>
          <h1>إدارة {indexLabel}</h1>
          <p className={list.description}>
            {isAlpha
              ? "نظّم فهارس المكتبة الألفبائية، وتابع العناوين والكتب المرتبطة بكل فهرس."
              : "نظّم فهارس المكتبة حسب الموضوع، وتابع العناوين والكتب المرتبطة بكل فهرس."}
          </p>
        </div>
        <Link
          href={`${basePath}/new`}
          className="ui-button ui-button--primary ui-focus"
        >
          <span aria-hidden="true">＋</span> إنشاء فهرس
        </Link>
      </header>
      {notice === "deleted" && (
        <div className={styles.notice} role="status">
          تم حذف الفهرس بنجاح.
        </div>
      )}
      <section className={list.card} aria-labelledby="indexes-list-heading">
        <div className={detail.sectionHeading}>
          <div>
            <span className={detail.eyebrow}>
              {isAlpha ? "الفهارس الألف بائية" : "الفهارس الموضوعية"}
            </span>
            <h2 id="indexes-list-heading">
              {hasSearch ? "نتائج البحث" : "سجل الفهارس"}
            </h2>
          </div>
          <span className={detail.resultCount}>
            {formatArabicNumber(paginator.meta.total)}{" "}
            {hasSearch ? "نتيجة بحث" : "فهرس مسجّل"}
          </span>
        </div>
        <form
          action={basePath}
          className={detail.searchForm}
          role="search"
          aria-label={`البحث في ${indexLabel}`}
        >
          <label>
            <span>البحث</span>
            <input
              className="ui-input"
              type="search"
              name="search"
              defaultValue={query.search}
              placeholder="الرقم أو الرمز أو الموضوع"
            />
          </label>
          <Button type="submit">بحث</Button>
          {hasSearch && (
            <Link
              href={basePath}
              className="ui-button ui-button--secondary ui-focus"
            >
              مسح البحث
            </Link>
          )}
        </form>
        {paginator.data.length === 0 ? (
          <EmptyState
            title={
              hasSearch
                ? "لا توجد نتائج مطابقة"
                : isAlpha
                  ? "لا توجد فهارس ألف بائية بعد"
                  : "لا توجد فهارس موضوعية بعد"
            }
            description={
              hasSearch
                ? "جرّب عبارة بحث مختلفة أو اعرض كل الفهارس."
                : isAlpha
                  ? "ابدأ بإضافة أول فهرس ألف بائي."
                  : "ابدأ بإضافة أول فهرس موضوعي."
            }
            action={
              <Link
                href={hasSearch ? basePath : `${basePath}/new`}
                className="ui-button ui-button--primary ui-focus"
              >
                {hasSearch ? "عرض كل الفهارس" : "إنشاء فهرس"}
              </Link>
            }
          />
        ) : (
          <>
            <div className={list.tableContainer}>
              <div
                className={list.tableWrap}
                tabIndex={0}
                role="region"
                aria-labelledby="indexes-list-heading"
              >
                <table className={list.table}>
                  <caption className={detail.srOnly}>
                    سجل {indexLabel} وإحصاءات العناوين والمجلدات والأغلفة
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">{isAlpha ? "اسم الفهرس" : "الموضوع"}</th>
                      <th scope="col">الرقم</th>
                      <th scope="col">الرمز</th>
                      <th scope="col">العناوين</th>
                      <th scope="col">المجلدات</th>
                      <th scope="col">الأغلفة</th>
                      <th scope="col">آخر تحديث</th>
                      <th scope="col">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginator.data.map((subjectIndex) => (
                      <tr key={subjectIndex.id}>
                        <td data-label={isAlpha ? "اسم الفهرس" : "الموضوع"}>
                          <Link
                            href={`${basePath}/${subjectIndex.id}`}
                            className={`${list.subjectLink} ui-focus`}
                          >
                            {subjectIndex.subject}
                          </Link>
                        </td>
                        <td data-label="الرقم">
                          <span className={detail.rowNumber}>
                            {toArabicDigits(subjectIndex.number)}
                          </span>
                        </td>
                        <td data-label="الرمز">
                          <bdi className={list.code}>{subjectIndex.code}</bdi>
                        </td>
                        <td data-label="العناوين">
                          {formatArabicNumber(subjectIndex.title_count)}
                        </td>
                        <td data-label="المجلدات">
                          {formatArabicNumber(subjectIndex.volume_count)}
                        </td>
                        <td data-label="الأغلفة">
                          {formatArabicNumber(subjectIndex.cover_count)}
                        </td>
                        <td data-label="آخر تحديث">
                          {formatSubjectIndexDate(subjectIndex.updated_at)}
                        </td>
                        <td data-label="الإجراءات">
                          <div className={detail.rowActions}>
                            <Link
                              href={`${basePath}/${subjectIndex.id}`}
                              className="ui-button ui-button--secondary ui-focus"
                              aria-label={`عرض ${subjectIndex.subject}`}
                            >
                              عرض
                            </Link>
                            <Link
                              href={`${basePath}/${subjectIndex.id}/edit`}
                              className="ui-button ui-button--secondary ui-focus"
                              aria-label={`تعديل ${subjectIndex.subject}`}
                            >
                              تعديل
                            </Link>
                            <Button
                              variant="danger"
                              className={detail.deleteButton ?? ""}
                              aria-label={`حذف ${subjectIndex.subject}`}
                              onClick={() => {
                                setError(null);
                                setDeleteTarget(subjectIndex);
                              }}
                            >
                              حذف
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className={detail.tableFooter}>
              <p>
                عرض {formatArabicNumber(paginator.meta.from ?? 0)}–
                {formatArabicNumber(paginator.meta.to ?? 0)} من{" "}
                {formatArabicNumber(paginator.meta.total)}
              </p>
              <nav
                className={detail.pagination}
                aria-label={`صفحات ${indexLabel}`}
              >
                <Link
                  href={subjectIndexesListHref(query, {
                    page: Math.max(1, paginator.meta.current_page - 1),
                  })}
                  aria-disabled={paginator.meta.current_page <= 1}
                  tabIndex={paginator.meta.current_page <= 1 ? -1 : undefined}
                  className={`ui-button ui-button--secondary ui-focus ${paginator.meta.current_page <= 1 ? styles.disabledLink : ""}`}
                >
                  السابق
                </Link>
                <span>
                  صفحة {formatArabicNumber(paginator.meta.current_page)} من{" "}
                  {formatArabicNumber(paginator.meta.last_page)}
                </span>
                <Link
                  href={subjectIndexesListHref(query, {
                    page: Math.min(
                      paginator.meta.last_page,
                      paginator.meta.current_page + 1,
                    ),
                  })}
                  aria-disabled={
                    paginator.meta.current_page >= paginator.meta.last_page
                  }
                  tabIndex={
                    paginator.meta.current_page >= paginator.meta.last_page
                      ? -1
                      : undefined
                  }
                  className={`ui-button ui-button--secondary ui-focus ${paginator.meta.current_page >= paginator.meta.last_page ? styles.disabledLink : ""}`}
                >
                  التالي
                </Link>
              </nav>
            </div>
          </>
        )}
      </section>
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !deleting && !open && setDeleteTarget(null)}
        title="حذف الفهرس نهائياً"
        dismissible={!deleting}
        footer={
          <div className={styles.actions}>
            <Button
              variant="secondary"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              تراجع
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              disabled={deleting}
              onClick={() => void confirmDelete()}
            >
              تأكيد الحذف
            </Button>
          </div>
        }
      >
        <div className={styles.dangerMessage}>
          <strong>{deleteTarget?.subject}</strong>
          <p>سيتم حذف الفهرس نهائياً إذا لم يكن يحتوي على عناصر.</p>
          {error && <p role="alert">{error}</p>}
        </div>
      </Dialog>
    </section>
  );
}
