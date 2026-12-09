"use client";
import { withDisplayDigits } from "@/shared/lib/arabic-format";
import { donationMoney } from "@/shared/components/currency/donation-money-value";
import type { ReactNode } from "react";

import { ProjectMediaGallery } from "./project-media-gallery";
import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Badge, Button, Card, Dialog } from "@/shared/components/ui";
import { projectStatuses } from "../domain/donations.contracts";
import {
  formatAcceptanceDate,
} from "../presentation/donations.format";
import {
  actionLabels,
  stateActions,
  type ProjectAction,
  type ProjectDetail,
} from "./projects.contracts";
import { ProjectClientError, projectRequest } from "./projects.client";
import {
  projectFields,
  projectIssues,
  type ProjectIssue,
} from "./project-validation";
import styles from "../categories/categories.module.css";
const meanings: Record<ProjectAction, string> = {
  publish: "سيصبح المشروع منشوراً إذا استوفى شروط الخادم وفترة القبول.",
  pause: "سيتوقف المشروع مؤقتاً عن حالة النشر.",
  resume: "سيعود المشروع إلى حالة النشر إذا استوفى الشروط.",
  close:
    "سيُغلق باب التبرعات ويبقى سجل المشروع متاحاً للزوار. الحجوزات غير المحسومة قد تمنع الإغلاق.",
  archive:
    "ستُنقل حالة المشروع إلى الأرشيف، وهي حالة نهائية. الحجوزات غير المحسومة قد تمنع الأرشفة.",
};
const publicStateLabels = {
  active: "جارٍ جمع التبرعات",
  funded: "اكتمل التمويل",
  expired: "انتهت فترة التبرعات",
  closed: "مغلق للتبرعات",
  upcoming: "لم تبدأ فترة التبرعات",
  reserved: "السعة المتاحة محجوزة مؤقتاً",
  unavailable: "غير متاح للتبرع",
};
export function ProjectDetailView({
  initial,
  canManage,
  media,
}: {
  initial: ProjectDetail;
  canManage: boolean;
  media: Array<{
    id: number;
    type: string;
    url: string;
    caption: string | null;
  }>;
}) {
  const [project, setProject] = useState(initial),
    [selected, setSelected] = useState<ProjectAction | null>(null),
    [pending, setPending] = useState(false),
    [error, setError] = useState<string | null>(null),
    [issues, setIssues] = useState<ProjectIssue[]>([]),
    [success, setSuccess] = useState<string | null>(null);
  const lock = useRef(false),
    errorRef = useRef<HTMLDivElement>(null),
    router = useRouter();
  async function confirm() {
    if (
      !selected ||
      !canManage ||
      lock.current ||
      !stateActions[project.status].includes(selected)
    )
      return;
    lock.current = true;
    setPending(true);
    setError(null);
    setIssues([]);
    setSuccess(null);
    try {
      const saved = await projectRequest("POST", project.id, {}, selected);
      setProject(saved);
      setSuccess(`تم تأكيد إجراء «${actionLabels[selected]}».`);
      setSelected(null);
      router.refresh();
    } catch (reason) {
      if (reason instanceof ProjectClientError) {
        if (reason.status === 401 || reason.status === 403)
          router.push(
            reason.status === 401 ? "/login" : "/dashboard/no-access",
          );
        if (reason.status === 422 || reason.status === 409) {
          try {
            setProject(await projectRequest("GET", project.id));
          } catch {
            /* Keep prior state explicitly unconfirmed. */
          }
        }
      }
      setError(
        reason instanceof ProjectClientError &&
          (reason.status === 422 || reason.status === 409)
          ? "تعذر تنفيذ الإجراء. راجع السبب التالي قبل المحاولة مرة أخرى."
          : (reason as Error).message,
      );
      setIssues(
        reason instanceof ProjectClientError
          ? projectIssues(reason.fieldErrors, project)
          : [],
      );
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  const facts: Array<[string, ReactNode]> = [
    ["المرجع", project.reference],
    ["الحالة", projectStatuses[project.status]],
    ["التصنيف", project.category.name ?? "—"],
    ["الدولة", project.country_code ?? "—"],
    ["المستفيدون", project.beneficiary_count?.toLocaleString(withDisplayDigits("ar-EG")) ?? "—"],
    ["العملة", project.currency],
    [
      "المبلغ المستهدف",
      donationMoney(project.target_amount_minor, project.currency),
    ],
    [
      "المبلغ المحصل",
      donationMoney(project.collected_amount_minor, project.currency),
    ],
    [
      "السعة المتبقية بعد الحجوزات",
      donationMoney(project.remaining_amount_minor, project.currency),
    ],
    ["نسبة التمويل", `${project.progress_percent.toLocaleString(withDisplayDigits("ar-EG"))}%`],
    [
      "حالة التمويل",
      project.financial_status === "goal_reached"
        ? "اكتمل التمويل"
        : project.financial_status === "fully_reserved"
          ? "السعة المتاحة محجوزة مؤقتاً"
          : "لم يكتمل التمويل",
    ],
    ["بداية القبول", formatAcceptanceDate(project.acceptance_starts_at)],
    ["نهاية القبول", formatAcceptanceDate(project.acceptance_ends_at)],
    [
      "حالة الحملة للزوار",
      project.public_state
        ? publicStateLabels[project.public_state]
        : "غير متاحة",
    ],
    [
      "قبول تبرع جديد",
      project.accepts_donations === true ? "متاح وفق تحقق الخادم" : "غير متاح",
    ],
  ];
  return (
    <section dir="rtl" className={styles.stack}>
      <ProjectMediaGallery
        media={media}
        projectId={project.id}
        title={project.title}
        coverId={project.cover_image?.id}
        canManage={canManage}
      />
      {success && <Alert>{success}</Alert>}
      <Card>
        <Badge>{projectStatuses[project.status]}</Badge>
        <dl className={styles.facts}>
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                <bdi>{value}</bdi>
              </dd>
            </div>
          ))}
        </dl>
        <p>
          السعة المتبقية تستبعد المبالغ المحصلة والمحجوزة. الحجوزات ليست تبرعات
          محصلة.
        </p>
        <h2>الوصف المختصر</h2>
        <p className={styles.description}>{project.short_description ?? "—"}</p>
        <h2>الوصف الكامل</h2>
        <p className={styles.description}>{project.description ?? "—"}</p>
      </Card>
      {canManage && (
        <Card>
          <div className={styles.actions}>
            <Link
              className="ui-button ui-button--secondary ui-focus"
              href={`/dashboard/donations/projects/${project.id}/edit`}
            >
              تعديل المشروع
            </Link>
            {stateActions[project.status].map((action) => (
              <Button
                key={action}
                disabled={pending}
                onClick={() => {
                  setSelected(action);
                  setError(null);
                  setIssues([]);
                }}
              >
                {actionLabels[action]}
              </Button>
            ))}
          </div>
        </Card>
      )}
      <Link
        href="/dashboard/donations/projects"
        className="ui-button ui-button--secondary ui-focus"
      >
        العودة إلى المشاريع
      </Link>
      <Dialog
        open={!!selected}
        title="تأكيد تغيير حالة المشروع"
        dismissible={!pending}
        onOpenChange={(open) => {
          if (!open && !lock.current) setSelected(null);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => setSelected(null)}
            >
              إلغاء
            </Button>
            <Button
              loading={pending}
              disabled={
                !selected || !stateActions[project.status].includes(selected)
              }
              onClick={confirm}
            >
              تأكيد الإجراء
            </Button>
          </>
        }
      >
        <p>المشروع: {project.title}</p>
        <p>
          المرجع: <bdi>{project.reference}</bdi>
        </p>
        <p>{selected ? actionLabels[selected] : ""}</p>
        <p>{selected ? meanings[selected] : ""}</p>
        {error && (
          <div
            ref={errorRef}
            tabIndex={-1}
            className={styles.validationSummary}
          >
            <Alert variant="error">
              <strong>لم يتم تغيير حالة المشروع</strong>
              <p>{error}</p>
              {issues.length > 0 && (
                <ul>
                  {issues.map((issue, index) => (
                    <li key={index}>
                      <p>{issue.message}</p>
                      {issue.field && canManage && (
                        <Link
                          className="ui-button ui-button--secondary ui-focus"
                          href={`/dashboard/donations/projects/${project.id}/edit#${projectFields[issue.field].id}`}
                        >
                          مراجعة {projectFields[issue.field].label} ←
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Alert>
          </div>
        )}
      </Dialog>
    </section>
  );
}
