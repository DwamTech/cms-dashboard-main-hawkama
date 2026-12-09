"use client";

import Link from "next/link";
import { useState } from "react";

import { Button, Card, Dialog, EmptyState } from "@/shared/components/ui";
import { formatArabicNumber, toArabicDigits } from "@/shared/lib/arabic-format";
import {
  deleteSubjectIndex,
  deleteSubjectIndexItem,
} from "../application/subject-indexes.client";
import type {
  ResourcePagination,
  SubjectIndex,
  SubjectIndexItem,
  SubjectIndexItemsQuery,
} from "../domain/subject-indexes.contracts";
import { subjectIndexItemsHref } from "../infrastructure/subject-indexes.query";
import { formatSubjectIndexDate } from "./subject-indexes.presentation";
import {
  subjectIndexRouteContext,
  type SubjectIndexRouteContext,
} from "../domain/subject-index-route-context";
import styles from "./subject-indexes.module.css";
import detail from "./subject-index-detail.module.css";

export function SubjectIndexDetailView({
  subjectIndex,
  items,
  itemQuery,
  notice,
  routeContext = subjectIndexRouteContext,
}: {
  subjectIndex: SubjectIndex;
  items: ResourcePagination<SubjectIndexItem>;
  itemQuery: SubjectIndexItemsQuery;
  notice?: "created" | "updated" | "item-created" | "item-updated" | undefined;
  routeContext?: SubjectIndexRouteContext;
}) {
  const [deleteIndexOpen, setDeleteIndexOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState<SubjectIndexItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmIndexDelete() {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteSubjectIndex(subjectIndex.id, routeContext.type);
      window.location.assign(`${routeContext.basePath}?notice=deleted`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر حذف الفهرس.");
    } finally {
      setDeleting(false);
    }
  }

  async function confirmItemDelete() {
    if (!deleteItem || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteSubjectIndexItem(
        subjectIndex.id,
        deleteItem.id,
        routeContext.type,
      );
      window.location.assign(
        `${subjectIndexItemsHref(subjectIndex.id, itemQuery)}${subjectIndexItemsHref(subjectIndex.id, itemQuery).includes("?") ? "&" : "?"}notice=item-deleted`,
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر حذف العنصر.");
    } finally {
      setDeleting(false);
    }
  }

  const itemSearch = Boolean(itemQuery.search);
  const indexLabel =
    routeContext.type === "alpha_index"
      ? "الفهرس الألف بائي"
      : "الفهرس الموضوعي";
  return (
    <section className={detail.workspace} dir="rtl">
      <Link
        href={routeContext.basePath}
        className={`${styles.backLink} ${detail.backLink} ui-focus`}
      >
        <span aria-hidden="true">→</span> العودة إلى {indexLabel}
      </Link>
      {notice && (
        <div className={styles.notice} role="status">
          {notice === "created"
            ? "تم إنشاء الفهرس بنجاح."
            : notice === "updated"
              ? "تم حفظ تعديلات الفهرس بنجاح."
              : notice === "item-created"
                ? "تمت إضافة العنصر بنجاح."
                : "تم حفظ تعديلات العنصر بنجاح."}
        </div>
      )}
      <section className={detail.hero} aria-label="بيانات الفهرس">
        <div className={detail.identity}>
          <div className={detail.badges}>
            <span className={detail.typeBadge}>{indexLabel}</span>
            <span className={detail.numberBadge}>
              رقم {toArabicDigits(subjectIndex.number)}
            </span>
          </div>
          <h1>{subjectIndex.subject}</h1>
          <dl className={detail.metadata}>
            <div>
              <dt>رمز الفهرس</dt>
              <dd>
                <bdi>{subjectIndex.code}</bdi>
              </dd>
            </div>
            <div>
              <dt>تاريخ الإنشاء</dt>
              <dd>{formatSubjectIndexDate(subjectIndex.created_at)}</dd>
            </div>
            <div>
              <dt>آخر تحديث</dt>
              <dd>{formatSubjectIndexDate(subjectIndex.updated_at)}</dd>
            </div>
          </dl>
        </div>
        <div className={detail.heroActions}>
          <Link
            href={`${routeContext.basePath}/${subjectIndex.id}/items/new`}
            className="ui-button ui-button--primary ui-focus"
          >
            <span aria-hidden="true">＋</span> إضافة عنوان/كتاب
          </Link>
          <div className={detail.secondaryActions}>
            <Link
              href={`${routeContext.basePath}/${subjectIndex.id}/edit`}
              className="ui-button ui-button--secondary ui-focus"
            >
              تعديل الفهرس
            </Link>
            <Button
              variant="danger"
              className={detail.deleteButton ?? ""}
              onClick={() => {
                setError(null);
                setDeleteIndexOpen(true);
              }}
            >
              حذف الفهرس
            </Button>
          </div>
        </div>
      </section>
      <section
        aria-labelledby="index-statistics-heading"
        className={detail.statistics}
      >
        <div className={detail.statsHeading}>
          <h2 id="index-statistics-heading">الفهرس في أرقام</h2>
          <p>إحصاءات مسجّلة يدويًا، لا تتغير تلقائيًا بإضافة الكتب.</p>
        </div>
        <div className={detail.stats}>
          {[
            {
              label: "عدد العناوين",
              value: subjectIndex.title_count,
              path: "M5 4h10l4 4v12H5V4Zm9 0v5h5M8 13h8M8 16h5",
            },
            {
              label: "عدد المجلدات",
              value: subjectIndex.volume_count,
              path: "M4 4h4v16H4V4Zm6 0h4v16h-4V4Zm6 1 4-1 3 15-4 1-3-15Z",
            },
            {
              label: "عدد الأغلفة",
              value: subjectIndex.cover_count,
              path: "M5 4h14v16H5V4Zm4 0v16M12 8h4M12 11h4",
            },
          ].map((stat) => (
            <article key={stat.label} className={detail.stat}>
              <span className={detail.statIcon} aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={stat.path} />
                </svg>
              </span>
              <div>
                <span>{stat.label}</span>
                <strong>{formatArabicNumber(stat.value)}</strong>
              </div>
            </article>
          ))}
        </div>
      </section>
      <Card className={detail.itemsCard ?? ""}>
        <div className={detail.sectionHeading}>
          <div>
            <span className={detail.eyebrow}>محتويات الفهرس</span>
            <h2 id="index-items-heading">العناوين والكتب</h2>
          </div>
          <span className={detail.resultCount}>
            {formatArabicNumber(items.meta.total)}{" "}
            {itemSearch ? "نتيجة بحث" : "عنصر مسجّل"}
          </span>
        </div>
        <form
          action={`${routeContext.basePath}/${subjectIndex.id}`}
          className={detail.searchForm}
          role="search"
          aria-label="البحث في كتب الفهرس"
        >
          <label>
            <span>البحث في العناصر</span>
            <input
              className="ui-input"
              type="search"
              name="item_search"
              defaultValue={itemQuery.search}
              placeholder="العنوان أو الناشر أو التصنيف"
            />
          </label>
          <Button type="submit">بحث</Button>
          {itemSearch && (
            <Link
              href={`${routeContext.basePath}/${subjectIndex.id}`}
              className="ui-button ui-button--secondary ui-focus"
            >
              مسح البحث
            </Link>
          )}
        </form>
        {items.data.length === 0 ? (
          <EmptyState
            title={
              itemSearch
                ? "لا توجد عناصر مطابقة"
                : "لا توجد عناصر مرتبطة بهذا الفهرس"
            }
            description={
              itemSearch
                ? "جرّب عبارة بحث مختلفة."
                : "أضف عنواناً أو كتاباً إلى هذا الفهرس."
            }
            action={
              !itemSearch ? (
                <Link
                  href={`${routeContext.basePath}/${subjectIndex.id}/items/new`}
                  className="ui-button ui-button--primary ui-focus"
                >
                  إضافة عنصر
                </Link>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className={detail.tableContainer}>
              <div
                className={detail.tableWrap}
                tabIndex={0}
                role="region"
                aria-labelledby="index-items-heading"
              >
                <table className={detail.table}>
                  <caption className={detail.srOnly}>
                    العناوين والكتب المسجلة في {subjectIndex.subject}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">العنوان وملحقاته</th>
                      <th scope="col">الناشر</th>
                      <th scope="col">الطبعة</th>
                      <th scope="col">سنة النشر</th>
                      <th scope="col">التصنيف</th>
                      <th scope="col">الملاحظات</th>
                      <th scope="col">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.data.map((item, position) => (
                      <tr key={item.id}>
                        <td data-label="العنوان وملحقاته">
                          <div className={detail.bookIdentity}>
                            <span
                              className={detail.rowNumber}
                              aria-hidden="true"
                            >
                              {formatArabicNumber(
                                (items.meta.from ?? 1) + position,
                              )}
                            </span>
                            <div>
                              <strong>{item.title}</strong>
                              {item.attachments && (
                                <small>{item.attachments}</small>
                              )}
                            </div>
                          </div>
                        </td>
                        <td data-label="الناشر">{item.publisher ?? "—"}</td>
                        <td data-label="الطبعة">{item.edition ?? "—"}</td>
                        <td data-label="سنة النشر">
                          {item.publication_year ?? "—"}
                        </td>
                        <td data-label="التصنيف">
                          {item.classification ? (
                            <span className={detail.classification}>
                              {item.classification}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td data-label="الملاحظات" className={detail.notes}>
                          {item.notes ?? "—"}
                        </td>
                        <td data-label="الإجراءات">
                          <div className={detail.rowActions}>
                            <Link
                              href={`${routeContext.basePath}/${subjectIndex.id}/items/${item.id}/edit`}
                              className="ui-button ui-button--secondary ui-focus"
                              aria-label={`تعديل ${item.title}`}
                            >
                              تعديل
                            </Link>
                            <Button
                              variant="danger"
                              className={detail.deleteButton ?? ""}
                              aria-label={`حذف ${item.title}`}
                              onClick={() => {
                                setError(null);
                                setDeleteItem(item);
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
                عرض {formatArabicNumber(items.meta.from ?? 0)}–
                {formatArabicNumber(items.meta.to ?? 0)} من{" "}
                {formatArabicNumber(items.meta.total)}
              </p>
              <nav
                className={detail.pagination}
                aria-label="صفحات عناصر الفهرس"
              >
                <Link
                  href={subjectIndexItemsHref(subjectIndex.id, itemQuery, {
                    page: Math.max(1, items.meta.current_page - 1),
                  })}
                  aria-disabled={items.meta.current_page <= 1}
                  tabIndex={items.meta.current_page <= 1 ? -1 : undefined}
                  className={`ui-button ui-button--secondary ui-focus ${items.meta.current_page <= 1 ? styles.disabledLink : ""}`}
                >
                  السابق
                </Link>
                <span>
                  صفحة {formatArabicNumber(items.meta.current_page)} من{" "}
                  {formatArabicNumber(items.meta.last_page)}
                </span>
                <Link
                  href={subjectIndexItemsHref(subjectIndex.id, itemQuery, {
                    page: Math.min(
                      items.meta.last_page,
                      items.meta.current_page + 1,
                    ),
                  })}
                  aria-disabled={
                    items.meta.current_page >= items.meta.last_page
                  }
                  tabIndex={
                    items.meta.current_page >= items.meta.last_page
                      ? -1
                      : undefined
                  }
                  className={`ui-button ui-button--secondary ui-focus ${items.meta.current_page >= items.meta.last_page ? styles.disabledLink : ""}`}
                >
                  التالي
                </Link>
              </nav>
            </div>
          </>
        )}
      </Card>
      <Dialog
        open={deleteIndexOpen}
        onOpenChange={(open) => !deleting && !open && setDeleteIndexOpen(false)}
        title="حذف الفهرس نهائياً"
        dismissible={!deleting}
        footer={
          <div className={styles.actions}>
            <Button
              variant="secondary"
              disabled={deleting}
              onClick={() => setDeleteIndexOpen(false)}
            >
              تراجع
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              disabled={deleting}
              onClick={() => void confirmIndexDelete()}
            >
              تأكيد الحذف
            </Button>
          </div>
        }
      >
        <div className={styles.dangerMessage}>
          <strong>{subjectIndex.subject}</strong>
          <p>سيتم حذف الفهرس نهائياً إذا لم يكن يحتوي على عناصر.</p>
          {error && <p role="alert">{error}</p>}
        </div>
      </Dialog>
      <Dialog
        open={deleteItem !== null}
        onOpenChange={(open) => !deleting && !open && setDeleteItem(null)}
        title="حذف العنصر نهائياً"
        dismissible={!deleting}
        footer={
          <div className={styles.actions}>
            <Button
              variant="secondary"
              disabled={deleting}
              onClick={() => setDeleteItem(null)}
            >
              تراجع
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              disabled={deleting}
              onClick={() => void confirmItemDelete()}
            >
              تأكيد الحذف
            </Button>
          </div>
        }
      >
        <div className={styles.dangerMessage}>
          <strong>{deleteItem?.title}</strong>
          <p>سيتم حذف العنصر نهائياً. لا يمكن التراجع عن هذه العملية.</p>
          {error && <p role="alert">{error}</p>}
        </div>
      </Dialog>
    </section>
  );
}
