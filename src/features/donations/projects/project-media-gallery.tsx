"use client";
import { withDisplayDigits } from "@/shared/lib/arabic-format";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Badge, Card, Dialog } from "@/shared/components/ui";
import styles from "./project-media-gallery.module.css";

type Preview = {
  id: number;
  type: string;
  url: string;
  caption: string | null;
};
function PreviewImage({ item, title }: { item: Preview; title: string }) {
  const [broken, setBroken] = useState(false);
  return broken ? (
    <span className={styles.unavailable}>
      تعذر تحميل الصورة. جرّب تحديث الصفحة أو راجع الوسائط.
    </span>
  ) : (
    <Image
      src={item.url}
      alt={item.caption || title}
      width={1000}
      height={640}
      unoptimized
      onError={() => setBroken(true)}
    />
  );
}
export function ProjectMediaGallery({
  media,
  projectId,
  title,
  coverId,
  canManage,
}: {
  media: Preview[];
  projectId: number;
  title: string;
  coverId?: number | undefined;
  canManage: boolean;
}) {
  const [selected, setSelected] = useState<Preview | null>(null);
  const images = media.filter((item) => item.type === "image");
  const videos = media.filter((item) => item.type === "video");
  return (
    <Card>
      <section
        className={styles.gallery}
        aria-labelledby="project-media-heading"
      >
        <header className={styles.heading}>
          <div>
            <h2 id="project-media-heading">وسائط المشروع</h2>
            <p>
              {images.length.toLocaleString(withDisplayDigits("ar-EG"))} صور ·{" "}
              {videos.length.toLocaleString(withDisplayDigits("ar-EG"))} فيديوهات قابلة للمعاينة
            </p>
          </div>
          <Link
            className="ui-button ui-button--secondary ui-focus"
            href={`/dashboard/donations/projects/${projectId}/media`}
          >
            {canManage
              ? "إدارة صور وفيديوهات المشروع"
              : "عرض جميع وسائط المشروع"}
          </Link>
        </header>
        {media.length === 0 ? (
          <div className={styles.empty}>
            <strong>لا توجد وسائط قابلة للمعاينة حاليًا</strong>
            <p>
              راجع وسائط المشروع لعرض المرفقات أو إضافة صورة رئيسية وصور
              وفيديوهات.
            </p>
          </div>
        ) : (
          <>
            {images.length > 0 && (
              <div className={styles.images}>
                {images.map((item, index) => (
                  <figure
                    className={index === 0 ? styles.featured : ""}
                    key={item.id}
                  >
                    <button
                      type="button"
                      className={styles.preview}
                      onClick={() => setSelected(item)}
                      aria-label={`تكبير الصورة: ${item.caption || `صورة المشروع ${index + 1}`}`}
                    >
                      <PreviewImage item={item} title={title} />
                      <span className={styles.zoom}>تكبير الصورة ↗</span>
                    </button>
                    <figcaption>
                      <span>{item.caption || `صورة المشروع ${index + 1}`}</span>
                      {item.id === coverId && <Badge>الصورة الرئيسية</Badge>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
            {videos.length > 0 && (
              <section className={styles.videos}>
                <h3>فيديوهات المشروع</h3>
                <div>
                  {videos.map((item, index) => (
                    <figure key={item.id}>
                      <video
                        controls
                        preload="metadata"
                        playsInline
                        src={item.url}
                        aria-label={
                          item.caption || `فيديو المشروع ${index + 1}`
                        }
                        onError={(event) => {
                          const note =
                            event.currentTarget.parentElement?.querySelector(
                              "[data-video-error]",
                            );
                          if (note) note.removeAttribute("hidden");
                        }}
                      />
                      <p data-video-error hidden>
                        تعذرت معاينة الفيديو. يمكنك محاولة فتح الملف مباشرة.
                      </p>
                      <figcaption>
                        <span>
                          {item.caption || `فيديو المشروع ${index + 1}`}
                        </span>
                        <a href={item.url} target="_blank" rel="noreferrer">
                          فتح الفيديو ↗
                        </a>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
        <Dialog
          size="wide"
          open={selected !== null}
          title={selected?.caption || "معاينة صورة المشروع"}
          onOpenChange={(open) => {
            if (!open) setSelected(null);
          }}
        >
          <div className={styles.lightbox}>
            {selected && (
              <>
                <PreviewImage key={selected.id} item={selected} title={title} />
                <a
                  className="ui-button ui-button--secondary ui-focus"
                  href={selected.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  فتح الصورة بالحجم الأصلي ↗
                </a>
              </>
            )}
          </div>
        </Dialog>
      </section>
    </Card>
  );
}
