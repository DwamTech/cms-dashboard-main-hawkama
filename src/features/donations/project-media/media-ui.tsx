"use client";
import Image from "next/image";
import Link from "next/link";
import { dashboardCopy } from "@/core/config/dashboard-copy";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Dialog,
  Input,
  Label,
  Select,
} from "@/shared/components/ui";
import {
  projectRequest,
  ProjectClientError,
} from "../projects/projects.client";
import {
  mediaSnapshotSchema,
  mediaPreviewUrl,
  projectImages,
  approvedType,
  attachSchema,
  type MediaSnapshot,
  type GalleryChoice,
  type Attachment,
} from "./media.contracts";
import { mediaMutation } from "./media.client";
import styles from "./media.module.css";
function MediaPreview({
  item,
  label,
  origin,
}: {
  item: Attachment | GalleryChoice;
  label: string;
  origin: string | undefined;
}) {
  const [broken, setBroken] = useState(false),
    url = mediaPreviewUrl(item, origin);
  if (!url || broken) return <p>المعاينة غير متاحة لهذا الملف.</p>;
  return item.type === "image" ? (
    <a href={url} target="_blank" rel="noreferrer">
      <Image
        unoptimized
        src={url}
        width={280}
        height={170}
        alt={label}
        onError={() => setBroken(true)}
      />
    </a>
  ) : (
    <a href={url} target="_blank" rel="noreferrer">
      عرض ملف الفيديو
    </a>
  );
}
function AttachmentCard({
  item,
  cover = false,
  canManage,
  pending,
  galleryOrder,
  title,
  origin,
  onCover,
  onMove,
  onDetach,
}: {
  item: Attachment;
  cover?: boolean;
  canManage: boolean;
  pending: boolean;
  galleryOrder: number[];
  title: string;
  origin: string | undefined;
  onCover(id: number): void;
  onMove(id: number, direction: number): void;
  onDetach(item: Attachment): void;
}) {
  return (
    <Card>
      <article className={styles.item} aria-label={`وسيط ${item.id}`}>
        {cover && <Badge>الصورة الرئيسية</Badge>}
        <MediaPreview
          item={item}
          label={item.caption || `وسيط المشروع ${title}`}
          origin={origin}
        />
        <p className={styles.caption}>
          {item.caption || `وسيط المشروع رقم ${item.id}`}
        </p>
        {canManage && (
          <div className={styles.actions}>
            {item.type === "image" && !cover && (
              <>
                <Button disabled={pending} onClick={() => onCover(item.id)}>
                  تعيين كصورة رئيسية
                </Button>
                <Button
                  variant="secondary"
                  disabled={pending || galleryOrder.indexOf(item.id) === 0}
                  onClick={() => onMove(item.id, -1)}
                  aria-label={`نقل الصورة ${item.id} لأعلى`}
                >
                  لأعلى
                </Button>
                <Button
                  variant="secondary"
                  disabled={
                    pending ||
                    galleryOrder.indexOf(item.id) === galleryOrder.length - 1
                  }
                  onClick={() => onMove(item.id, 1)}
                  aria-label={`نقل الصورة ${item.id} لأسفل`}
                >
                  لأسفل
                </Button>
              </>
            )}
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => onDetach(item)}
            >
              إزالة من المشروع
            </Button>
          </div>
        )}
      </article>
    </Card>
  );
}
export function ProjectMediaView({
  initial,
  choices,
  canManage,
  canSelect,
  catalogAvailable,
  backendOrigin,
}: {
  initial: MediaSnapshot;
  choices: GalleryChoice[];
  canManage: boolean;
  canSelect: boolean;
  catalogAvailable: boolean;
  backendOrigin: string | undefined;
}) {
  const [project, setProject] = useState(initial),
    [pending, setPending] = useState(false),
    [error, setError] = useState<string | null>(null),
    [success, setSuccess] = useState<string | null>(null),
    [role, setRole] = useState<"cover" | "gallery" | "video">("gallery"),
    [asset, setAsset] = useState(""),
    [caption, setCaption] = useState(""),
    [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({}),
    [detaching, setDetaching] = useState<Attachment | null>(null),
    [draft, setDraft] = useState<number[] | null>(null);
  const lock = useRef(false),
    errorRef = useRef<HTMLDivElement>(null),
    dialogError = useRef<HTMLDivElement>(null),
    router = useRouter();
  const images = projectImages(project),
    galleryOrder = draft ?? project.gallery_images.map((item) => item.id);
  const fail = (reason: unknown) => {
    setError((reason as Error).message);
    setFieldErrors(
      reason instanceof ProjectClientError ? reason.fieldErrors : {},
    );
    if (
      reason instanceof ProjectClientError &&
      [401, 403].includes(reason.status)
    )
      router.push(reason.status === 401 ? "/login" : "/dashboard/no-access");
    requestAnimationFrame(() =>
      (detaching ? dialogError : errorRef).current?.focus(),
    );
  };
  async function refresh() {
    const data = mediaSnapshotSchema.parse(
      await projectRequest("GET", project.id),
    );
    setProject(data);
    setDraft(null);
    router.refresh();
  }
  async function run(
    operation: "attach" | "cover" | "reorder" | "detach",
    id?: number,
    input?: Parameters<typeof mediaMutation>[2],
  ) {
    if (!canManage || lock.current) return;
    lock.current = true;
    setPending(true);
    setError(null);
    setFieldErrors({});
    setSuccess(null);
    try {
      await mediaMutation(project.id, operation, input, id);
      setSuccess(
        operation === "detach"
          ? "تمت إزالة الوسيط من المشروع فقط. الملف الأصلي باقٍ في المعرض."
          : operation === "reorder"
            ? "تم تأكيد ترتيب الصور."
            : operation === "cover"
              ? "تم تأكيد الصورة الرئيسية."
              : "تم تأكيد إرفاق الوسيط.",
      );
      setDetaching(null);
      if (operation === "attach") {
        setCaption("");
        setAsset("");
      }
      try {
        await refresh();
      } catch {
        setError(
          "تم تأكيد العملية، لكن تعذر تحديث العرض. حدّث الصفحة للتحقق من المرفقات الحالية قبل إجراء آخر.",
        );
        setDraft(null);
      }
    } catch (reason) {
      fail(reason);
      if (
        reason instanceof ProjectClientError &&
        [404, 409, 422].includes(reason.status)
      ) {
        try {
          await refresh();
        } catch {
          /* retain last confirmed state and error */
        }
      }
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  function attach(event: FormEvent) {
    event.preventDefault();
    if (!canSelect || !catalogAvailable || lock.current) return;
    const parsed = attachSchema.safeParse({
      gallery_media_id: Number(asset),
      role,
      caption: caption || null,
    });
    if (!parsed.success) {
      setError("راجع الملف والتعليق؛ الحد الأقصى للتعليق 255 حرفاً.");
      setFieldErrors({
        caption: ["اختر ملفاً صالحاً وتعليقاً لا يتجاوز 255 حرفاً."],
      });
      requestAnimationFrame(() => errorRef.current?.focus());
      return;
    }
    void run("attach", undefined, parsed.data);
  }
  function move(id: number, direction: number) {
    const order = [...galleryOrder],
      index = order.indexOf(id),
      next = index + direction;
    if (next < 0 || next >= order.length || pending) return;
    [order[index], order[next]] = [order[next]!, order[index]!];
    setDraft(order);
    setSuccess(null);
  }
  const preview = (item: Attachment | GalleryChoice, label: string) => (
    <MediaPreview
      key={item.url}
      item={item}
      label={label}
      origin={backendOrigin}
    />
  );
  const cardProps = {
    canManage,
    pending,
    galleryOrder,
    title: project.title,
    origin: backendOrigin,
    onCover: (id: number) => {
      void run("cover", id);
    },
    onMove: move,
    onDetach: (item: Attachment) => {
      setDetaching(item);
      setError(null);
    },
  };
  const available = choices.filter(
    (item) =>
      item.type === (role === "video" ? "video" : "image") &&
      approvedType(item.type, item.mime_type),
  );
  return (
    <section dir="rtl" className={styles.stack}>
      <p>
        المرجع: <bdi>{project.reference}</bdi> — الصور: {images.length} —
        الفيديوهات: {project.videos.length}
      </p>
      {success && <Alert>{success}</Alert>}
      {error && !detaching && (
        <div ref={errorRef} tabIndex={-1}>
          <Alert variant="error">
            {error}
            {Object.entries(fieldErrors)
              .filter(
                ([key]) => key !== "gallery_media_id" && key !== "caption",
              )
              .flatMap(([, messages]) => messages)
              .map((text, i) => (
                <p key={i}>{text}</p>
              ))}
          </Alert>
        </div>
      )}
      <h2>الصورة الرئيسية</h2>
      {project.cover_image ? (
        <AttachmentCard item={project.cover_image} cover {...cardProps} />
      ) : (
        <Card>لا توجد صورة رئيسية.</Card>
      )}
      <h2>صور المعرض</h2>
      {draft && (
        <Alert>هذا ترتيب مقترح لم يُحفظ بعد؛ الصورة الرئيسية ثابتة.</Alert>
      )}
      <div className={styles.grid}>
        {galleryOrder
          .map((id) => project.gallery_images.find((item) => item.id === id))
          .filter((item): item is Attachment => !!item)
          .map((item) => (
            <AttachmentCard key={item.id} item={item} {...cardProps} />
          ))}
      </div>
      {project.gallery_images.length === 0 && <Card>لا توجد صور إضافية.</Card>}
      {canManage && draft && (
        <div className={styles.actions}>
          <Button
            disabled={pending}
            onClick={() =>
              void run("reorder", undefined, {
                items: [
                  ...(project.cover_image ? [project.cover_image.id] : []),
                  ...galleryOrder,
                ].map((id, sort_order) => ({ id, sort_order })),
              })
            }
          >
            حفظ ترتيب الصور
          </Button>
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => setDraft(null)}
          >
            إلغاء الترتيب
          </Button>
        </div>
      )}
      <h2>الفيديوهات</h2>
      <div className={styles.grid}>
        {project.videos.map((item) => (
          <AttachmentCard key={item.id} item={item} {...cardProps} />
        ))}
      </div>
      {project.videos.length === 0 && <Card>لا توجد فيديوهات.</Card>}
      {canManage && (
        <Card>
          <h2>إرفاق وسيط من المعرض</h2>
          {!canSelect ? (
            <Alert>
              اختيار الملفات يتطلب صلاحية «
              {dashboardCopy.modules.gallery.navigation}». يمكنك إدارة المرفقات
              الحالية دون هذه الصلاحية.
            </Alert>
          ) : (
            <>
              <Link href="/dashboard/gallery-media/new">
                رفع ملفات عبر معرض الوسائط
              </Link>
              {!catalogAvailable ? (
                <Alert>
                  تعذر تحميل معرض الوسائط كاملاً. أعد تحميل الصفحة قبل اختيار
                  ملف.
                </Alert>
              ) : (
                <form
                  className={styles.stack}
                  aria-label="إرفاق وسيط"
                  onSubmit={attach}
                >
                  <fieldset disabled={pending} className={styles.fields}>
                    <Label htmlFor="media-role">نوع الإرفاق</Label>
                    <Select
                      id="media-role"
                      value={role}
                      onValueChange={(value) => {
                        setRole(value as typeof role);
                        setAsset("");
                      }}
                      options={[
                        { value: "cover", label: "صورة رئيسية" },
                        { value: "gallery", label: "صورة في المعرض" },
                        { value: "video", label: "فيديو" },
                      ]}
                    />
                    <Label htmlFor="media-asset">الملف المتاح</Label>
                    <Select
                      id="media-asset"
                      aria-invalid={!!fieldErrors.gallery_media_id}
                      {...(fieldErrors.gallery_media_id
                        ? { "aria-describedby": "media-asset-error" }
                        : {})}
                      value={asset}
                      onValueChange={setAsset}
                      options={[
                        { value: "", label: "اختر ملفاً" },
                        ...available.map((item) => ({
                          value: String(item.id),
                          label: `${item.original_name} — ${item.id}`,
                        })),
                      ]}
                    />
                    {fieldErrors.gallery_media_id && (
                      <p id="media-asset-error">
                        {fieldErrors.gallery_media_id.join(" ")}
                      </p>
                    )}
                    {asset &&
                      available.find((item) => String(item.id) === asset) &&
                      preview(
                        available.find((item) => String(item.id) === asset)!,
                        "معاينة الملف المختار",
                      )}
                    <Label htmlFor="media-caption">
                      التعليق (اختياري، حتى 255 حرفاً)
                    </Label>
                    <Input
                      id="media-caption"
                      value={caption}
                      onChange={(event) => setCaption(event.target.value)}
                      aria-invalid={!!fieldErrors.caption}
                      aria-describedby={
                        fieldErrors.caption ? "media-caption-error" : undefined
                      }
                    />
                    {fieldErrors.caption && (
                      <p id="media-caption-error">
                        {fieldErrors.caption.join(" ")}
                      </p>
                    )}
                    <Button
                      type="submit"
                      disabled={!asset || pending}
                      loading={pending}
                    >
                      إرفاق الوسيط
                    </Button>
                  </fieldset>
                </form>
              )}
            </>
          )}
        </Card>
      )}
      <Link href={`/dashboard/donations/projects/${project.id}`}>
        العودة إلى المشروع
      </Link>
      <Dialog
        open={!!detaching}
        title="إزالة من المشروع"
        dismissible={!pending}
        onOpenChange={(open) => {
          if (!open && !lock.current) setDetaching(null);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => setDetaching(null)}
            >
              إلغاء
            </Button>
            <Button
              loading={pending}
              onClick={() => {
                if (detaching) void run("detach", detaching.id);
              }}
            >
              تأكيد الإزالة
            </Button>
          </>
        }
      >
        <p className={styles.caption}>
          {detaching?.caption || `وسيط المشروع رقم ${detaching?.id}`}
        </p>
        <p>
          ستتم إزالة المرفق من هذا المشروع فقط. لن يُحذف الملف الأصلي من معرض
          الوسائط.
        </p>
        {error && (
          <div ref={dialogError} tabIndex={-1}>
            <Alert variant="error">
              {error}
              {Object.values(fieldErrors).flat().join(" ")}
            </Alert>
          </div>
        )}
      </Dialog>
    </section>
  );
}
