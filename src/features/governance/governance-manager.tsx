"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  governancePageSchema,
  governanceLabels,
  type GovernanceDocument,
  type GovernancePage,
  type GovernanceType,
} from "./governance.contracts";
import styles from "./governance-manager.module.css";

type ApiResult = {
  success: boolean;
  error?: { message?: string; fieldErrors?: Record<string, string[]> };
};
function failure(result: ApiResult): string {
  return (
    Object.values(result.error?.fieldErrors ?? {})
      .flat()
      .join(" — ") ||
    result.error?.message ||
    "تعذّر تنفيذ العملية. حاول مرة أخرى."
  );
}
export function GovernanceManager({ type }: { type: GovernanceType }) {
  const endpoint = `/api/governance-documents/${type}`;
  const [data, setData] = useState<GovernancePage | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [publication, setPublication] = useState("");
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editor, setEditor] = useState<GovernanceDocument | "new" | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousEditor = useRef<typeof editor>(null);
  useEffect(() => {
    if (editor !== previousEditor.current) headingRef.current?.focus();
    previousEditor.current = editor;
  }, [editor]);
  function openEditor(value: GovernanceDocument | "new" | null) {
    setEditor(value);
    setError("");
    setNotice("");
  }
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({
      page: String(page),
      per_page: "12",
      search,
    });
    if (publication) query.set("is_published", publication);
    fetch(`${endpoint}?${query}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(failure(result));
        const parsed = governancePageSchema.safeParse(result.data);
        if (!parsed.success) throw new Error("استجابة المستندات غير صالحة.");
        if (!controller.signal.aborted) {
          setData(parsed.data);
          setError("");
        }
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            reason instanceof Error ? reason.message : "تعذّر تحميل المستندات.",
          );
          setData(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [endpoint, page, search, publication, revision]);

  async function mutate(
    method: "POST" | "PUT" | "DELETE",
    id?: number,
    body?: FormData,
  ) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${endpoint}${id ? `/${id}` : ""}`, {
        method,
        ...(body ? { body } : {}),
      });
      const result: ApiResult = await response.json();
      if (!response.ok || !result.success) throw new Error(failure(result));
      setNotice(method === "DELETE" ? "تم حذف المستند." : "تم حفظ المستند.");
      setEditor(null);
      setLoading(true);
      refresh();
      return true;
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "تعذّر تنفيذ العملية.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("is_published", form.has("is_published") ? "1" : "0");
    const file = form.get("file_path");
    if (file instanceof File && file.size === 0) form.delete("file_path");
    if (file instanceof File && file.size > 20 * 1024 * 1024) {
      setError("الحد الأقصى لحجم PDF هو 20 MB.");
      return;
    }
    await mutate(
      editor === "new" ? "POST" : "PUT",
      typeof editor === "object" && editor ? editor.id : undefined,
      form,
    );
  }
  function toggle(item: GovernanceDocument) {
    const form = new FormData();
    form.set("title", item.title);
    form.set("description", item.description ?? "");
    form.set("published_at", item.published_at);
    form.set(
      "report_year",
      item.report_year === null ? "" : String(item.report_year),
    );
    form.set("sort_order", String(item.sort_order));
    form.set("is_published", item.is_published ? "0" : "1");
    void mutate("PUT", item.id, form);
  }
  const current = editor && editor !== "new" ? editor : null;
  const filtered = Boolean(search || publication);
  const label = governanceLabels[type];
  return (
    <section className={styles.root} dir="rtl" aria-label="إدارة المستندات">
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>
            الحوكمة والتقارير <span>/</span>{" "}
            {editor ? label : "إدارة المستندات"}
          </p>
          <h1 ref={headingRef} tabIndex={-1}>
            {editor ? (current ? "تعديل المستند" : "إضافة مستند جديد") : label}
          </h1>
          <p className={styles.pageDescription}>
            {editor
              ? "أضف تفاصيل المستند وملف PDF، ثم اختر إعدادات ظهوره في الموقع."
              : "نظّم مستنداتك وتابع نشرها في الموقع من مكان واحد."}
          </p>
        </div>
        {editor ? (
          <button
            type="button"
            className={styles.button}
            disabled={busy}
            onClick={() => openEditor(null)}
          >
            <Icon name="back" /> العودة إلى المستندات
          </button>
        ) : (
          <button
            type="button"
            className={`${styles.button} ${styles.primary}`}
            disabled={busy}
            onClick={() => openEditor("new")}
          >
            <Icon name="plus" /> إضافة مستند
          </button>
        )}
      </header>
      {error && (
        <div role="alert" className={`${styles.message} ${styles.error}`}>
          <Icon name="info" />
          <span>{error}</span>
          {!editor && (
            <button
              type="button"
              className={styles.textButton}
              onClick={() => {
                setLoading(true);
                refresh();
              }}
            >
              إعادة المحاولة
            </button>
          )}
        </div>
      )}
      {notice && (
        <div role="status" className={`${styles.message} ${styles.success}`}>
          <Icon name="check" />
          {notice}
        </div>
      )}
      {editor ? (
        <DocumentEditor
          key={current?.id ?? "new"}
          current={current}
          type={type}
          endpoint={endpoint}
          busy={busy}
          onSubmit={save}
          onCancel={() => openEditor(null)}
        />
      ) : (
        <div className={styles.panel}>
          <div className={styles.panelHeading}>
            <div className={styles.sectionTitle}>
              <span className={styles.sectionIcon}>
                <Icon name="documents" />
              </span>
              <div>
                <h2>
                  المستندات{" "}
                  <span className={styles.count}>{data?.total ?? "—"}</span>
                </h2>
                <p>
                  {filtered
                    ? "نتائج البحث والتصفية الحالية"
                    : "جميع المستندات المضافة في هذا القسم"}
                </p>
              </div>
            </div>
            <span className={styles.formatHint}>
              PDF <span>حتى 20 MB لكل ملف</span>
            </span>
          </div>
          <form
            className={styles.filters}
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              setSearch(String(form.get("search") ?? ""));
              setPublication(String(form.get("publication") ?? ""));
              setPage(1);
              setLoading(true);
              refresh();
            }}
          >
            <label className={styles.searchField}>
              <span>البحث بالعنوان</span>
              <div className={styles.searchInput}>
                <Icon name="search" />
                <input
                  name="search"
                  maxLength={200}
                  type="search"
                  placeholder="ابحث عن مستند…"
                />
              </div>
            </label>
            <label className={styles.filterField}>
              <span>حالة النشر</span>
              <select
                name="publication"
                aria-label="حالة النشر"
                defaultValue={publication}
              >
                <option value="">جميع الحالات</option>
                <option value="1">منشور / مجدول</option>
                <option value="0">مسودة</option>
              </select>
            </label>
            <button className={styles.button} type="submit">
              <Icon name="filter" /> تطبيق
            </button>
            {filtered && (
              <button
                type="reset"
                className={styles.textButton}
                onClick={() => {
                  setSearch("");
                  setPublication("");
                  setPage(1);
                  setLoading(true);
                  refresh();
                }}
              >
                مسح التصفية
              </button>
            )}
          </form>
          <div
            className={`${styles.tableWrap} ui-responsive-table-wrap`}
            role="region"
            aria-label="جدول المستندات"
            tabIndex={0}
            aria-busy={loading}
          >
            <table className={`${styles.table} ui-responsive-table`}>
              <thead>
                <tr>
                  <th scope="col">المستند</th>
                  <th scope="col">حالة النشر</th>
                  <th scope="col">تاريخ النشر</th>
                  <th scope="col">الملف</th>
                  <th scope="col">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} data-label="الحالة">
                      <div className={styles.empty} role="status">
                        <span className={styles.spinner} />
                        <h3>جارٍ تحميل المستندات…</h3>
                        <p>ستظهر القائمة هنا بعد لحظات.</p>
                      </div>
                    </td>
                  </tr>
                ) : !data && error ? (
                  <tr>
                    <td colSpan={5} data-label="الحالة">
                      <div className={styles.empty}>
                        <span className={styles.emptyIcon}>
                          <Icon name="info" />
                        </span>
                        <h3>تعذّر تحميل القائمة</h3>
                        <p>حاول إعادة التحميل من رسالة الخطأ أعلاه.</p>
                      </div>
                    </td>
                  </tr>
                ) : data?.data.length === 0 ? (
                  <tr>
                    <td colSpan={5} data-label="الحالة">
                      <div className={styles.empty}>
                        <span className={styles.emptyIcon}>
                          <Icon name={filtered ? "search" : "documents"} />
                        </span>
                        <h3>لا توجد مستندات مطابقة.</h3>
                        <p>
                          {filtered
                            ? "جرّب عنوانًا مختلفًا أو غيّر حالة النشر لعرض نتائج أخرى."
                            : "أضف أول مستند لهذا القسم، ثم اختر نشره أو حفظه كمسودة."}
                        </p>
                        {!filtered && (
                          <button
                            className={`${styles.button} ${styles.primary}`}
                            type="button"
                            onClick={() => openEditor("new")}
                          >
                            <Icon name="plus" /> إضافة أول مستند
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  data?.data.map((item) => {
                    const state = publicationState(item);
                    return (
                      <tr key={item.id}>
                        <td data-label="الوثيقة">
                          <div className={styles.documentCell}>
                            <span className={styles.pdfIcon}>
                              <Icon name="file" />
                            </span>
                            <div className={styles.documentText}>
                              <strong>{item.title}</strong>
                              <small>
                                {item.report_year !== null
                                  ? `سنة التقرير: ${item.report_year} · `
                                  : ""}
                                ترتيب العرض: {item.sort_order}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td data-label="النشر">
                          <span
                            className={`${styles.status} ${styles[state.tone]}`}
                          >
                            <span />
                            {state.label}
                          </span>
                        </td>
                        <td data-label="التاريخ">
                          <time
                            dateTime={item.published_at}
                            className={styles.date}
                          >
                            {item.published_at}
                          </time>
                          {item.report_year !== null && (
                            <small>تقرير عام {item.report_year}</small>
                          )}
                        </td>
                        <td data-label="الحجم">
                          <span className={styles.fileSize}>
                            PDF <span>· {formatSize(item.file_size)}</span>
                          </span>
                          <div className={styles.fileActions}>
                            <a
                              href={`${endpoint}/${item.id}/file`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              عرض PDF <Icon name="external" />
                            </a>
                            <a
                              href={`${endpoint}/${item.id}/file?download=1`}
                              aria-label={`تنزيل ${item.title}`}
                              title="تنزيل PDF"
                            >
                              <Icon name="download" />
                            </a>
                          </div>
                        </td>
                        <td data-label="الإجراءات">
                          <div className={styles.actions}>
                            <button
                              className={styles.rowButton}
                              type="button"
                              disabled={busy}
                              onClick={() => openEditor(item)}
                            >
                              <Icon name="edit" /> تعديل
                            </button>
                            <button
                              className={styles.rowButton}
                              type="button"
                              disabled={busy}
                              onClick={() => toggle(item)}
                            >
                              <Icon name={item.is_published ? "hide" : "eye"} />
                              {item.is_published ? "إلغاء النشر" : "نشر"}
                            </button>
                            <button
                              className={`${styles.rowButton} ${styles.deleteButton}`}
                              type="button"
                              disabled={busy}
                              aria-label="حذف"
                              title="حذف المستند"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    "هل تريد حذف هذا المستند وملفه نهائيًا؟",
                                  )
                                )
                                  void mutate("DELETE", item.id);
                              }}
                            >
                              <Icon name="trash" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <footer className={styles.pagination}>
            <p>
              {data?.total
                ? `عرض ${(data.current_page - 1) * data.per_page + 1}–${Math.min(data.current_page * data.per_page, data.total)} من ${data.total} مستند`
                : "0 مستند"}
            </p>
            <nav aria-label="صفحات المستندات">
              <button
                className={styles.button}
                type="button"
                disabled={loading || page <= 1}
                onClick={() => {
                  setLoading(true);
                  setPage(page - 1);
                }}
              >
                <Icon name="back" /> السابق
              </button>
              <span>
                صفحة <b>{data?.current_page ?? 1}</b> من {data?.last_page ?? 1}
              </span>
              <button
                className={styles.button}
                type="button"
                disabled={loading || !data || page >= data.last_page}
                onClick={() => {
                  setLoading(true);
                  setPage(page + 1);
                }}
              >
                التالي <Icon name="forward" />
              </button>
            </nav>
          </footer>
        </div>
      )}
    </section>
  );
}

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`;
}
function publicationState(item: GovernanceDocument) {
  if (!item.is_published) return { label: "مسودة", tone: "draft" } as const;
  return item.published_at > new Date().toISOString().slice(0, 10)
    ? ({ label: "مجدول", tone: "scheduled" } as const)
    : ({ label: "منشور", tone: "published" } as const);
}
function DocumentEditor({
  current,
  type,
  endpoint,
  busy,
  onSubmit,
  onCancel,
}: {
  current: GovernanceDocument | null;
  type: GovernanceType;
  endpoint: string;
  busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onCancel: () => void;
}) {
  const [published, setPublished] = useState(current?.is_published ?? true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  return (
    <form onSubmit={onSubmit} className={styles.editor}>
      <fieldset disabled={busy} className={styles.fieldset}>
        <div className={styles.editorGrid}>
          <div className={styles.editorMain}>
            <section
              className={styles.panel}
              aria-labelledby="document-details-heading"
            >
              <div className={styles.panelHeading}>
                <div className={styles.sectionTitle}>
                  <span className={styles.sectionIcon}>
                    <Icon name="edit" />
                  </span>
                  <div>
                    <h2 id="document-details-heading">بيانات المستند</h2>
                    <p>عنوان واضح ووصف يساعد الزائر على معرفة المحتوى</p>
                  </div>
                </div>
              </div>
              <div className={styles.fields}>
                <label className={styles.field}>
                  عنوان المستند <span className={styles.required}>مطلوب</span>
                  <input
                    name="title"
                    required
                    maxLength={255}
                    placeholder="اكتب عنوان المستند كما سيظهر في الموقع"
                    defaultValue={current?.title ?? ""}
                  />
                </label>
                <label className={styles.field}>
                  الوصف <span className={styles.optional}>اختياري</span>
                  <textarea
                    name="description"
                    maxLength={10000}
                    rows={6}
                    placeholder="نبذة مختصرة عن محتوى المستند…"
                    defaultValue={current?.description ?? ""}
                  />
                  <small>
                    يظهر هذا الوصف مع تفاصيل المستند في الموقع العام.
                  </small>
                </label>
                <div className={styles.fieldRow}>
                  {type !== "regulations" && (
                    <label className={styles.field}>
                      سنة التقرير{" "}
                      <span className={styles.optional}>اختياري</span>
                      <input
                        name="report_year"
                        type="number"
                        min={1900}
                        max={2200}
                        placeholder="مثال: 2026"
                        defaultValue={current?.report_year ?? ""}
                      />
                    </label>
                  )}
                  <label className={styles.field}>
                    ترتيب العرض
                    <input
                      name="sort_order"
                      type="number"
                      min={0}
                      max={1000000}
                      defaultValue={current?.sort_order ?? 0}
                    />
                    <small>الأرقام الأقل تظهر أولًا في القائمة.</small>
                  </label>
                </div>
              </div>
            </section>
            <section
              className={styles.panel}
              aria-labelledby="document-file-heading"
            >
              <div className={styles.panelHeading}>
                <div className={styles.sectionTitle}>
                  <span className={styles.sectionIcon}>
                    <Icon name="upload" />
                  </span>
                  <div>
                    <h2 id="document-file-heading">ملف المستند</h2>
                    <p>
                      {current
                        ? "احتفظ بالملف الحالي أو ارفع نسخة بديلة"
                        : "أرفق النسخة النهائية بصيغة PDF"}
                    </p>
                  </div>
                </div>
              </div>
              <div className={styles.fields}>
                {current && (
                  <div className={styles.currentFile}>
                    <span className={styles.pdfIcon}>
                      <Icon name="file" />
                    </span>
                    <div>
                      <strong>الملف الحالي</strong>
                      <small>PDF · {formatSize(current.file_size)}</small>
                    </div>
                    <a
                      className={styles.textButton}
                      href={`${endpoint}/${current.id}/file`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      عرض PDF <Icon name="external" />
                    </a>
                  </div>
                )}
                <label
                  className={`${styles.upload} ${selectedFile ? styles.uploadSelected : ""}`}
                >
                  <span className={styles.uploadIcon}>
                    <Icon name={selectedFile ? "check" : "upload"} />
                  </span>
                  <strong>
                    {selectedFile
                      ? selectedFile.name
                      : current
                        ? "اختر ملف PDF بديلًا"
                        : "اختر ملف PDF من جهازك"}
                  </strong>
                  <span>
                    {selectedFile
                      ? formatSize(selectedFile.size)
                      : "اضغط لاختيار الملف · PDF فقط · حتى 20 MB"}
                  </span>
                  <span className={styles.uploadBrowse}>
                    {selectedFile ? "تغيير الملف" : "تصفح الملفات"}
                  </span>
                  <input
                    name="file_path"
                    type="file"
                    accept="application/pdf,.pdf"
                    required={!current}
                    aria-label={
                      current ? "ملف PDF بديل (اختياري)" : "ملف PDF (مطلوب)"
                    }
                    aria-describedby="document-file-help"
                    onChange={(event) =>
                      setSelectedFile(event.target.files?.[0] ?? null)
                    }
                  />
                </label>
                <p id="document-file-help" className={styles.help}>
                  <Icon name="info" />
                  {current
                    ? "اختيار ملف بديل يستبدل الملف الحالي بعد نجاح الحفظ فقط."
                    : "تأكد من وضوح الملف واكتمال صفحاته قبل رفعه."}
                </p>
              </div>
            </section>
          </div>
          <aside className={styles.editorAside}>
            <section
              className={styles.panel}
              aria-labelledby="document-publishing-heading"
            >
              <div className={styles.panelHeading}>
                <div className={styles.sectionTitle}>
                  <span className={styles.sectionIcon}>
                    <Icon name="eye" />
                  </span>
                  <div>
                    <h2 id="document-publishing-heading">إعدادات النشر</h2>
                    <p>تحكّم في ظهور المستند للزوار</p>
                  </div>
                </div>
              </div>
              <div className={styles.fields}>
                <div className={styles.category}>
                  <span>القسم</span>
                  <strong>{governanceLabels[type]}</strong>
                </div>
                <label className={styles.field}>
                  تاريخ النشر <span className={styles.required}>مطلوب</span>
                  <input
                    name="published_at"
                    type="date"
                    required
                    defaultValue={
                      current?.published_at ??
                      new Date().toISOString().slice(0, 10)
                    }
                  />
                  <small>يمكنك اختيار تاريخ مستقبلي لجدولة النشر.</small>
                </label>
                <label className={styles.publishChoice}>
                  <span>
                    <strong>نشر في الموقع</strong>
                    <small>
                      {published
                        ? "سيظهر عند حلول تاريخ النشر."
                        : "حفظ كمسودة غير ظاهرة للزوار."}
                    </small>
                  </span>
                  <input
                    name="is_published"
                    type="checkbox"
                    checked={published}
                    onChange={(event) => setPublished(event.target.checked)}
                  />
                </label>
                <div className={styles.publicationNote}>
                  <Icon name={published ? "eye" : "hide"} />
                  <p>
                    {published
                      ? "المستند المنشور متاح للعرض والتنزيل في الموقع عند حلول تاريخه."
                      : "المسودات متاحة للإدارة فقط. يمكنك نشرها في أي وقت لاحقًا."}
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>
        <footer className={styles.editorFooter}>
          <p>
            <Icon name="info" /> التغييرات لا تُطبّق حتى تحفظ المستند.
          </p>
          <div>
            <button
              className={`${styles.button} ${styles.primary}`}
              disabled={busy}
              type="submit"
            >
              <Icon name="check" />
              {busy ? "جارٍ الحفظ…" : "حفظ المستند"}
            </button>
            <button
              className={styles.button}
              disabled={busy}
              type="button"
              onClick={onCancel}
            >
              إلغاء
            </button>
          </div>
        </footer>
      </fieldset>
    </form>
  );
}

type IconName =
  | "plus"
  | "back"
  | "forward"
  | "documents"
  | "file"
  | "search"
  | "filter"
  | "check"
  | "info"
  | "edit"
  | "trash"
  | "eye"
  | "hide"
  | "upload"
  | "download"
  | "external";
function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    plus: <path d="M12 5v14M5 12h14" />,
    back: <path d="m9 5 7 7-7 7M16 12H4" />,
    forward: <path d="m15 5-7 7 7 7M8 12h12" />,
    documents: (
      <>
        <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z" />
        <path d="M14 3v6h6M8 13h8M8 17h5" />
      </>
    ),
    file: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h5" />
      </>
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </>
    ),
    filter: (
      <>
        <path d="M4 6h16M7 12h10M10 18h4" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6M12 7h.01" />
      </>
    ),
    edit: (
      <>
        <path d="m15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-4-4L5 15Z" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    hide: (
      <>
        <path d="m3 3 18 18M10 5a11 11 0 0 1 12 7 18 18 0 0 1-3 4M6 6a18 18 0 0 0-4 6s3.5 7 10 7a12 12 0 0 0 5-1M10 10a3 3 0 0 0 4 4" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4" />
      </>
    ),
    external: (
      <>
        <path d="M14 3h7v7M21 3l-11 11M10 3H4a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-6" />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
