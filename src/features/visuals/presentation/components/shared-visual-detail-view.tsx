"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import type {
  VisualDetail,
  VisualMutationResult,
} from "../../domain/visuals.contracts";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  InlineError,
} from "@/shared/components/ui";
import { dashboardCopy } from "@/core/config/dashboard-copy";
import {
  ARABIC_DISPLAY_LOCALE,
  formatArabicNumber,
} from "@/shared/lib/arabic-format";

import styles from "./visuals.module.css";
import {
  resolveVisualMediaType,
  visualMediaTypeShortLabels,
} from "../../domain/visuals.media";
import { getVisualDetailPreview } from "./visual-detail.helpers";
import { VisualThumbnail } from "./visual-thumbnail";

type DeleteAction = (id: string) => Promise<VisualMutationResult>;

export function VisualDetailView({
  visual,
  deleteAction,
}: {
  visual: VisualDetail;
  deleteAction: DeleteAction;
}) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const preview = getVisualDetailPreview(visual);
  const kind = resolveVisualMediaType(visual).mediaType;
  const kindLabel = kind === null ? "غير محدد" : visualMediaTypeShortLabels[kind];
  const sourceLabel = visual.type === "upload" ? "ملف مرفوع" : "رابط خارجي";
  const keywords =
    visual.keywords
      ?.split(/[,،]/)
      .map((keyword) => keyword.trim())
      .filter(Boolean) ?? [];
  const deleteVisual = () => {
    if (isPending) return;
    startTransition(async () => {
      const result = await deleteAction(String(visual.id));
      if (!result.success) {
        setError(result.message);
        return;
      }
      router.replace("/dashboard/visuals");
      router.refresh();
    });
  };
  return (
    <div className={styles.stack}>
      {error && <InlineError>{error}</InlineError>}
      <Card className={styles.detailCard ?? ""}>
        <header className={styles.detailHeader}>
          <div className={styles.detailHeading}>
            <Badge variant={kind === "video" ? "success" : kind === "image" ? "warning" : "default"}>
              {kindLabel} · {sourceLabel}
            </Badge>
            <h2>{visual.title}</h2>
            <p>
              {visual.description || "لا يوجد وصف مضاف لهذه المرئية حتى الآن."}
            </p>
          </div>
          <div className={styles.detailActions}>
            <Link
              href={`/dashboard/visuals/${visual.id}/edit`}
              className="ui-button ui-button--primary ui-focus"
            >
              تعديل
            </Link>
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              حذف
            </Button>
            <Link
              href="/dashboard/visuals"
              className="ui-button ui-button--secondary ui-focus"
            >
              رجوع للقائمة
            </Link>
          </div>
        </header>

        <div className={styles.detailLayout}>
          <section className={styles.previewPanel}>
            <div className={styles.detailSectionTitle}>
              <span aria-hidden="true">▶</span>
              <div>
                <h3>معاينة المرئية</h3>
                <p>عرض المحتوى كما سيظهر للمستخدم.</p>
              </div>
            </div>
            <div className={styles.detailMediaFrame}>
              {preview.kind === "video" ? (
                <video
                  className={styles.mediaPreview}
                  src={preview.src}
                  poster={preview.poster}
                  controls
                  preload="metadata"
                  aria-label={`فيديو ${visual.title}`}
                />
              ) : preview.kind === "embed" ? (
                <iframe
                  className={styles.mediaPreview}
                  src={preview.src}
                  title={`فيديو ${visual.title}`}
                  allow="encrypted-media; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  sandbox="allow-scripts allow-same-origin allow-presentation"
                />
              ) : (
                <VisualThumbnail
                  src={
                    preview.kind === "image"
                      ? preview.src
                      : preview.kind === "unavailable"
                        ? preview.poster
                        : undefined
                  }
                  alt={`معاينة ${visual.title}`}
                  variant="detail"
                  fallbackLabel="لا توجد معاينة متاحة"
                />
              )}
            </div>
            {(preview.kind === "image" || preview.kind === "video") &&
              preview.external && (
                <a
                  className={`ui-button ui-button--secondary ui-focus ${styles.externalLink}`}
                  href={preview.src}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span aria-hidden="true">↗</span>
                  فتح الرابط في نافذة جديدة
                </a>
              )}
            {(preview.kind === "embed" ||
              (preview.kind === "unavailable" && preview.href)) && (
              <a
                className={`ui-button ui-button--secondary ui-focus ${styles.externalLink}`}
                href={preview.kind === "embed" ? preview.href : preview.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span aria-hidden="true">↗</span>
                فتح الرابط في نافذة جديدة
              </a>
            )}
          </section>

          <aside className={styles.detailSidebar}>
            <section className={styles.infoPanel}>
              <div className={styles.detailSectionTitle}>
                <span aria-hidden="true">i</span>
                <div>
                  <h3>بيانات المرئية</h3>
                  <p>المعلومات الأساسية المرتبطة بالمحتوى.</p>
                </div>
              </div>
              <dl className={styles.metadata}>
                <div>
                  <dt>النوع</dt>
                  <dd>
                    {kindLabel} · {sourceLabel}
                  </dd>
                </div>
                <div>
                  <dt>القسم</dt>
                  <dd>{visual.section?.name ?? "غير محدد"}</dd>
                </div>
                {visual.created_at && (
                  <div>
                    <dt>تاريخ الإنشاء</dt>
                    <dd>
                      {new Intl.DateTimeFormat(ARABIC_DISPLAY_LOCALE, {
                        dateStyle: "medium",
                      }).format(new Date(visual.created_at))}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            <div className={styles.statsGrid}>
              <div>
                <span aria-hidden="true">★</span>
                <small>التقييم</small>
                <strong>{visual.rating ?? "—"}</strong>
              </div>
              <div>
                <span aria-hidden="true">◉</span>
                <small>المشاهدات</small>
                <strong>
                  {visual.views_count === null ||
                  visual.views_count === undefined
                    ? "—"
                    : formatArabicNumber(visual.views_count)}
                </strong>
              </div>
            </div>

            <section className={styles.keywordsPanel}>
              <h3>الكلمات المفتاحية</h3>
              {keywords.length > 0 ? (
                <div className={styles.keywordList}>
                  {keywords.map((keyword) => (
                    <span key={keyword}>{keyword}</span>
                  ))}
                </div>
              ) : (
                <p>لا توجد كلمات مفتاحية مضافة.</p>
              )}
            </section>
          </aside>
        </div>
      </Card>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`حذف ${dashboardCopy.modules.visuals.singular}`}
        destructive
        confirmLabel={
          isPending
            ? "جارٍ الحذف…"
            : `حذف ${dashboardCopy.modules.visuals.singular}`
        }
        onConfirm={deleteVisual}
      >
        <p>سيتم حذف «{visual.title}». لا يمكن التراجع عن هذا الإجراء.</p>
      </ConfirmDialog>
    </div>
  );
}
