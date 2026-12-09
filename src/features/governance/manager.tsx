"use client";

import { useTouristMecca } from "@/features/website/deployment-context";
import { mediaPreviewUrl } from "@/features/publication-media/preview-url";


import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePageSection, notifyGovernanceChange } from "./client";
import type { ContentBlock, GovernancePage, PageValues } from "./contracts";
import styles from "./governance.module.css";
import { contentTypeLabels as labels } from "./contracts";
import { PageContentTable, isBlockComplete } from "./page-content-table";
import { GovernancePageCard } from "./page-card";
import { PageDetailsFields } from "./page-details-fields";
import { PageDetailsDialog } from "./page-details-dialog";
import { videoMaxBytes } from "@/features/publication-media/video-upload-limits";
import { uploadPageAsset } from "./asset-upload-client";

function BlockIcon({ type }: { type: ContentBlock["type"] }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {type === "article" ? (
        <>
          <path d="M6 4h12v16H6z" />
          <path d="M9 8h6M9 12h6M9 16h4" />
        </>
      ) : type === "video" ? (
        <>
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="m10 9 5 3-5 3z" />
        </>
      ) : type === "image" ? (
        <>
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8" cy="8" r="1.5" />
          <path d="m3 17 5-5 4 4 4-6 5 6" />
        </>
      ) : (
        <>
          <path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1ZM12 5v15" />
        </>
      )}
    </svg>
  );
}
const empty: PageValues = {
  title: "",
  slug: "",
  description: "",
  blocks: [],
  is_published: true,
  sort_order: null,
};

export function GovernanceManager({ id }: { id?: string }) {
  const { api: governanceApi, base, label, section } = usePageSection();
  const tourist = useTouristMecca();
  const router = useRouter();
  const [pages, setPages] = useState<GovernancePage[]>([]);
  const [values, setValues] = useState<PageValues>(empty);
  const [loading, setLoading] = useState(id !== "new");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<number | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [detailsPage, setDetailsPage] = useState<GovernancePage | null>(null);
  const [activeBlock, setActiveBlock] = useState<number | null>(null);
  const dirty = useRef(false);
  const editing = id !== undefined;

  useEffect(() => {
    let active = true;
    if (id === "new") return;
    governanceApi<GovernancePage | GovernancePage[]>(id ? `/${id}` : "")
      .then((data) => {
        if (active) {
          if (Array.isArray(data)) setPages(data);
          else setValues(data);
        }
      })
      .catch((reason) => {
        if (active) {
          setLoadFailed(true);
          setError(
            reason instanceof Error ? reason.message : "تعذر تحميل الصفحة.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, revision, governanceApi]);

  useEffect(() => {
    if (loading || !editing || loadFailed) return;
    const target = window.location.hash === "#page-items" ? "page-items" : null;
    if (target) {
      const frame = window.requestAnimationFrame(() =>
        document.getElementById(target)?.scrollIntoView({ block: "start" }),
      );
      return () => window.cancelAnimationFrame(frame);
    }
  }, [loading, editing, loadFailed]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  function change(next: Partial<PageValues>) {
    dirty.current = true;
    setValues((current) => ({ ...current, ...next }));
  }
  function blockChange(index: number, next: Partial<ContentBlock>) {
    change({
      blocks: values.blocks.map((block, i) =>
        i === index ? { ...block, ...next } : block,
      ),
    });
  }
  function move(index: number, direction: number) {
    const blocks = [...values.blocks];
    const target = index + direction;
    if (!blocks[index] || !blocks[target]) return;
    [blocks[index], blocks[target]] = [blocks[target]!, blocks[index]!];
    change({ blocks });
    setActiveBlock((current) =>
      current === index ? target : current === target ? index : current,
    );
  }
  function editBlock(index: number) {
    setActiveBlock(index);
    window.requestAnimationFrame(() => {
      const editor = document.getElementById("content-item-editor");
      editor?.scrollIntoView({ behavior: "smooth", block: "start" });
      editor?.querySelector("input")?.focus({ preventScroll: true });
    });
  }
  function removeBlock(index: number) {
    change({ blocks: values.blocks.filter((_, i) => i !== index) });
    setActiveBlock((current) =>
      current === index
        ? null
        : current !== null && current > index
          ? current - 1
          : current,
    );
  }
  function addBlock(type: ContentBlock["type"]) {
    if (values.blocks.length >= 100) return;
    change({
      blocks: [
        ...values.blocks,
        {
          type,
          title: "",
          ...(type === "article" ? { body: "" } : type === "section-heading" ? {} : { url: "", caption: "" }),
        },
      ],
    });
    editBlock(values.blocks.length);
  }
  async function upload(
    file: File,
    index: number,
    type: string,
    field: "url" | "cover_url" = "url",
  ) {
    const maxSize = type === "video" ? videoMaxBytes(tourist) : 50 * 1024 * 1024;
    if (file.size > maxSize) {
      setError(
        type === "video"
          ? `الحد الأقصى للفيديو ${tourist ? 3 : 1} جيجابايت.`
          : "الحد الأقصى للملف 50 ميجابايت.",
      );
      return;
    }
    setUploading(index);
    setUploadProgress(0);
    setError("");
    try {
      const result = await uploadPageAsset(
        file,
        type,
        section,
        setUploadProgress,
        tourist,
      );
      blockChange(index, { [field]: result.url });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر رفع الملف.");
    } finally {
      setUploading(null);
    }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy || uploading !== null) return;
    const incomplete = values.blocks.findIndex(
      (block) => !isBlockComplete(block),
    );
    if (incomplete !== -1) {
      editBlock(incomplete);
      setError(`استكمل بيانات العنصر ${incomplete + 1} قبل حفظ الصفحة.`);
      return;
    }
    const invalidLink = values.blocks.findIndex((block) => {
      if (!block.link?.trim()) return false;
      try {
        return (
          !["http:", "https:"].includes(new URL(block.link.trim()).protocol) ||
          block.link.length > 2048
        );
      } catch {
        return true;
      }
    });
    if (invalidLink !== -1) {
      editBlock(invalidLink);
      setError("أدخل رابط الصورة بصيغة https:// أو اتركه فارغًا.");
      return;
    }
    const invalidCover = values.blocks.findIndex((block) => {
      if (!block.cover_url?.trim()) return false;
      try {
        return (
          !["http:", "https:"].includes(
            new URL(block.cover_url.trim()).protocol,
          ) || block.cover_url.length > 2048
        );
      } catch {
        return true;
      }
    });
    if (invalidCover !== -1) {
      editBlock(invalidCover);
      setError("أدخل رابط صورة الغلاف بصيغة https:// أو اتركه فارغًا.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const page = await governanceApi<GovernancePage>(
        id === "new" ? "" : `/${id}`,
        {
          method: id === "new" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            id === "new" ? values : { blocks: values.blocks },
          ),
        },
      );
      dirty.current = false;
      notifyGovernanceChange();
      if (id === "new") router.replace(`${base}/pages/${page.id}`);
      else {
        setValues(page);
        setNotice("تم حفظ الصفحة وتحديث قائمة الموقع.");
      }
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر حفظ الصفحة.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(page: GovernancePage) {
    if (!window.confirm(`حذف صفحة «${page.title}»؟`)) return;
    setBusy(true);
    setError("");
    try {
      await governanceApi(`/${page.id}`, { method: "DELETE" });
      setPages((current) => current.filter((p) => p.id !== page.id));
      notifyGovernanceChange();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر الحذف.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.manager}>
      <div className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>{label}</span>
          <h1>
            {editing
              ? id === "new"
                ? `إنشاء صفحة ${label}`
                : values.title || `تعديل صفحة ${label}`
              : `إدارة ${label}`}
          </h1>
          <p>
            أنشئ صفحاتك واجمع المقالات والفيديو والصور والكتب بالترتيب المناسب.
          </p>
        </div>
        <div className={styles.actions}>
          {editing && (
            <Link className="ui-button ui-button--secondary" href={section === "programs" && !tourist ? `${base}/pages` : base}>
              كل الصفحات
            </Link>
          )}
          {!editing && (
            <Link
              className="ui-button ui-button--primary"
              href={`${base}/pages/new`}
            >
              إنشاء صفحة
            </Link>
          )}
        </div>
      </div>
      {error && (
        <div role="alert" className={styles.message}>
          {error}{" "}
          {loadFailed && (
            <button
              onClick={() => {
                setError("");
                setLoadFailed(false);
                setLoading(true);
                setRevision((x) => x + 1);
              }}
            >
              إعادة المحاولة
            </button>
          )}
        </div>
      )}
      {notice && (
        <div role="status" className={styles.message}>
          {notice}
        </div>
      )}
      {loading ? (
        <p role="status">جاري التحميل…</p>
      ) : !editing ? (
        <div className={styles.grid}>
          {!error && !pages.length && (
            <div className={styles.empty}>
              لا توجد صفحات بعد. ابدأ بإنشاء أول صفحة.
            </div>
          )}
          {pages.map((page) => (
            <GovernancePageCard
              key={page.id}
              page={page}
              busy={busy}
              onRemove={(page) => void remove(page)}
              onEditDetails={setDetailsPage}
            />
          ))}
        </div>
      ) : loadFailed ? null : (
        <form onSubmit={(event) => void save(event)} className={styles.form}>
          <fieldset
            disabled={busy || uploading !== null}
            style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
          >
            <div className={styles.blocks}>
              {id === "new" && (
                <section id="page-details" className={styles.details}>
                  <div className={styles.sectionTitle}>
                    <span>01</span>
                    <div>
                      <h2>بيانات الصفحة الجديدة</h2>
                      <p>أدخل البيانات الأساسية لإنشاء الصفحة.</p>
                    </div>
                  </div>
                  <PageDetailsFields values={values} onChange={change} />
                </section>
              )}
              {!values.is_section && <><div className={styles.sectionTitle}>
                <span>{id === "new" ? "02" : "01"}</span>
                <div>
                  <h2>
                    محتوى الصفحة <small>{values.blocks.length} عناصر</small>
                  </h2>
                  <p>أضف المحتوى بالترتيب الذي سيظهر به للزائر.</p>
                </div>
              </div>
              <div className={styles.addBlocks} aria-label="إضافة محتوى للصفحة">
                {(Object.keys(labels) as ContentBlock["type"][]).filter((type) => (section === "governance" && tourist) || type !== "section-heading").map((type) => (
                  <button
                    key={type}
                    type="button"
                    className={styles.addBlock}
                    disabled={values.blocks.length >= 100}
                    aria-label={`إضافة ${labels[type]}`}
                    onClick={() => addBlock(type)}
                  >
                    <span className={styles.addIcon}>
                      <BlockIcon type={type} />
                    </span>
                    <strong>{labels[type]}</strong>
                    <small>
                      إضافة إلى الصفحة <span aria-hidden="true">＋</span>
                    </small>
                  </button>
                ))}
              </div>
              <PageContentTable
                blocks={values.blocks}
                active={activeBlock}
                onEdit={editBlock}
                onMove={move}
                onRemove={removeBlock}
              />
              {values.blocks.map((block, index) =>
                activeBlock !== index ? null : (
                  <section
                    id="content-item-editor"
                    key={index}
                    className={styles.block}
                  >
                    <div className={styles.blockHead}>
                      <h3>
                        <span className={styles.blockNumber}>
                          {String(index + 1).padStart(2, "0")}
                        </span>{" "}
                        {labels[block.type]}
                      </h3>
                      <div className={styles.actions}>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveBlock(null);
                            const table = document.getElementById("page-items");
                            table?.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                            table?.focus({ preventScroll: true });
                          }}
                        >
                          رجوع للجدول
                        </button>
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => move(index, -1)}
                          aria-label={`نقل المحتوى ${index + 1} لأعلى`}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={index === values.blocks.length - 1}
                          onClick={() => move(index, 1)}
                          aria-label={`نقل المحتوى ${index + 1} لأسفل`}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className={styles.danger}
                          onClick={() => removeBlock(index)}
                        >
                          إزالة
                        </button>
                      </div>
                    </div>
                    <label className={styles.field}>
                      {block.type === "image"
                        ? "العنوان أسفل الصورة (اختياري)"
                        : "عنوان المحتوى"}
                      <input
                        maxLength={255}
                        placeholder={
                          block.type === "image"
                            ? "اكتب العنوان الذي سيظهر تحت الصورة"
                            : "عنوان المحتوى"
                        }
                        value={block.title ?? ""}
                        onChange={(event) =>
                          blockChange(index, { title: event.target.value })
                        }
                      />
                      {block.type === "image" && (
                        <small>
                          يظهر هذا العنوان مباشرة أسفل الصورة في الموقع. يمكنك
                          تركه فارغًا لعرض الصورة فقط.
                        </small>
                      )}
                    </label>
                    {block.type === "image" && (
                      <label className={styles.field}>
                        رابط عند الضغط على الصورة (اختياري)
                        <input
                          type="url"
                          dir="ltr"
                          placeholder="https://example.com"
                          maxLength={2048}
                          value={block.link ?? ""}
                          onChange={(event) =>
                            blockChange(index, { link: event.target.value })
                          }
                        />
                        <small>
                          يُفتح الرابط في تبويب جديد. اتركه فارغًا لتكبير الصورة
                          عند الضغط عليها.
                        </small>
                      </label>
                    )}
                    {block.type === "article" ? (
                      <label className={styles.field}>
                        نص المقالة
                        <textarea
                          required
                          rows={9}
                          maxLength={100000}
                          value={block.body ?? ""}
                          onChange={(event) =>
                            blockChange(index, { body: event.target.value })
                          }
                        />
                      </label>
                    ) : block.type === "section-heading" ? null : (
                      <>
                        <label className={styles.field}>
                          رابط {labels[block.type]}
                          <input
                            required
                            type="url"
                            dir="ltr"
                            value={block.url ?? ""}
                            onChange={(event) =>
                              blockChange(index, { url: event.target.value })
                            }
                          />
                        </label>
                        <label className={styles.field}>
                          أو ارفع ملفًا
                          <input
                            type="file"
                            accept={
                              block.type === "image"
                                ? "image/jpeg,image/png,image/webp,image/avif"
                                : block.type === "video"
                                  ? "video/mp4,video/webm"
                                  : ".pdf,.epub,.doc,.docx"
                            }
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) void upload(file, index, block.type);
                              event.target.value = "";
                            }}
                          />
                          <small className={styles.muted}>
                            {block.type === "video"
                              ? `حتى ${tourist ? 3 : 1} جيجابايت. الفيديو يقبل MP4 أو WebM أو رابط YouTube / Vimeo.`
                              : "حتى 50 ميجابايت."}
                          </small>
                        </label>
                        {block.type === "book" && (
                          <div className={styles.coverField}>
                            <label className={styles.field}>
                              صورة غلاف الكتاب أو الوثيقة (اختياري)
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/avif"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file)
                                    void upload(
                                      file,
                                      index,
                                      "image",
                                      "cover_url",
                                    );
                                  event.target.value = "";
                                }}
                              />
                              <small>
                                ارفع صورة مستقلة للغلاف. يُحفظ ملف الكتاب أو
                                الوثيقة كما هو.
                              </small>
                            </label>
                            <label className={styles.field}>
                              أو رابط صورة الغلاف
                              <input
                                type="url"
                                dir="ltr"
                                maxLength={2048}
                                value={block.cover_url ?? ""}
                                onChange={(event) =>
                                  blockChange(index, {
                                    cover_url: event.target.value,
                                  })
                                }
                              />
                            </label>
                            {block.cover_url && (
                              <>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  className={styles.coverPreview}
                                  src={mediaPreviewUrl(block.cover_url)}
                                  alt={block.title || "غلاف الكتاب أو الوثيقة"}
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    blockChange(index, { cover_url: null })
                                  }
                                >
                                  إزالة صورة الغلاف
                                </button>
                              </>
                            )}
                          </div>
                        )}
                        <label className={styles.field}>
                          {block.type === "image"
                            ? "وصف الصورة"
                            : "وصف المحتوى"}
                          <input
                            maxLength={1000}
                            value={block.caption ?? ""}
                            onChange={(event) =>
                              blockChange(index, {
                                caption: event.target.value,
                              })
                            }
                          />
                        </label>
                      </>
                    )}
                  </section>
                ),
              )}</>}
            </div>
          </fieldset>
          {uploading !== null && (
            <div className={styles.uploadStatus} role="status">
              <p>
                {uploadProgress < 100
                  ? "جاري رفع الملف… " + uploadProgress + "٪"
                  : "اكتمل النقل، جاري حفظ الملف…"}
              </p>
              <progress
                max={100}
                value={uploadProgress}
                aria-label="تقدم رفع الملف"
              />
            </div>
          )}
          <div className={styles.saveBar}>
            <div>
              <strong>
                {values.is_published
                  ? "سيتم نشر الصفحة بعد الحفظ"
                  : "الحفظ كمسودة"}
              </strong>
              <p>
                {values.blocks.length === 0 && section === "governance"
                  ? "يمكن حفظ الصفحة بدون عناصر محتوى."
                  : `${values.blocks.length} عناصر محتوى · تُثبَّت تعديلات العناصر بزر «حفظ الصفحة».`}
              </p>
            </div>
            <button
              disabled={
                busy ||
                uploading !== null ||
                Boolean(error && id !== "new" && !values.title)
              }
              className="ui-button ui-button--primary"
              type="submit"
            >
              {busy ? "جاري الحفظ…" : "حفظ الصفحة"}
            </button>
          </div>
        </form>
      )}
      {detailsPage && (
        <PageDetailsDialog
          key={detailsPage.id}
          page={detailsPage}
          onClose={() => setDetailsPage(null)}
          onSaved={(page) => {
            setPages((current) =>
              current
                .map((item) => (item.id === page.id ? page : item))
                .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
            );
            setDetailsPage(null);
            setNotice("تم حفظ بيانات الصفحة.");
            notifyGovernanceChange();
          }}
        />
      )}
    </div>
  );
}
