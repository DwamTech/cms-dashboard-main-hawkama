"use client";
import { requestStorage } from "../support-requests.contracts";
import { PreviousSupportRequests } from "./previous-support-requests";
import { SupportOperationReceiptPanel } from "./support-operation-receipt";
import { SupportDetailsCard as DetailsCard } from "./support-detail-parts";
import {
  SupportAttachments,
  SupportSectionNav,
  SupportTimelineCard,
  SupportWorkspaceHeader,
  SupportWorkspaceLayout,
  workspaceStyles as ws,
} from "./support-request-workspace";
import { useSupportManagement } from "../support-management.context";

import { useEffect, useState, type FormEvent } from "react";

import { Button, ErrorState, Select, Skeleton } from "@/shared/components/ui";
import {
  getInstitutionalSupportRequest,
  updateInstitutionalSupportRequest,
} from "../support-requests.client";
import {
  formatSupportAmount,
  formatSupportRequestDate,
  supportRequestAllStatuses,
  supportRequestStatusLabels,
  type InstitutionalSupportRequestDetail,
  type SupportRequestStatus,
} from "../support-requests.contracts";
import styles from "./support-requests.module.css";

const statusDescriptions: Record<SupportRequestStatus, string> = {
  pending: "طلب جديد لم تبدأ مراجعته بعد",
  waiting_for_documents: "بانتظار استكمال المستندات",
  documents_review: "المستندات قيد الفحص والمراجعة",
  completed: "اكتملت معالجة الطلب",
  rejected: "لم يستوفِ الطلب المتطلبات اللازمة",
  archived: "تمت أرشفة الطلب للرجوع إليه",
  deleted: "محذوف حذفًا منطقيًا؛ لا يُحذف من قاعدة البيانات ويمكن استعادته",
};

const statusOptions = supportRequestAllStatuses
  .filter((value) => value !== "archived" && value !== "deleted")
  .map((value) => ({
    value,
    label: supportRequestStatusLabels[value],
    description: statusDescriptions[value],
  }));

const institutionalValueLabels: Record<string, string> = {
  scientific: "علمي",
  dawah: "دعوي",
  social: "اجتماعي",
  charity: "خيري",
  udhiyah: "الأضاحي",
  education: "التعليم",
  mosques: "المساجد",
  bar: "على أوجه البر العامة",
  poor: "الفقراء",
  orphans: "الأيتام",
  quran: "القرآن وتعليمه",
  construction: "إنشائي",
  community: "مجتمعي",
  men: "رجال",
  women: "نساء",
  children: "أطفال",
  all: "الجميع",
  students: "طلبة علم",
  pilgrims: "ضيوف الرحمن",
  nonmuslims: "غير مسلمين",
  families: "الأسر",
  public: "الجمهور",
  other: "غير ذلك",
};

function institutionalValue(value: string | null): string | null {
  if (!value) return value;

  return institutionalValueLabels[value.trim().toLowerCase()] ?? value;
}

export function InstitutionalSupportRequestDetailView({ id }: { id: string }) {
  const management = useSupportManagement();
  const reportsEnabled = management.reports;
  const storageEnabled = management.storage;
  const supportCurrency = management.currency;
  const [item, setItem] = useState<InstitutionalSupportRequestDetail>();
  const [status, setStatus] = useState<SupportRequestStatus>("pending");
  const [rejectionReason, setRejectionReason] = useState("");
  const [responseMessage, setResponseMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void getInstitutionalSupportRequest(id, controller.signal)
      .then((result) => {
        if (!active) return;
        setItem(result);
        setStatus(result.status);
        setRejectionReason(result.rejection_reason ?? "");
        setResponseMessage(result.admin_response_message ?? "");
        setError("");
      })
      .catch((reason: unknown) => {
        if (
          active &&
          !(reason instanceof DOMException && reason.name === "AbortError")
        ) {
          setItem(undefined);
          setError(
            reason instanceof Error ? reason.message : "تعذر تحميل الطلب.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, reloadKey]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!item || saving) return;
    if (status === "rejected" && !rejectionReason.trim()) {
      setError("سبب الرفض مطلوب عند اختيار حالة مرفوض.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const updated = await updateInstitutionalSupportRequest(id, {
        status,
        rejection_reason: status === "rejected" ? rejectionReason.trim() : null,
        admin_response_message: responseMessage.trim() || null,
      });
      setItem(updated);
      setStatus(updated.status);
      setRejectionReason(updated.rejection_reason ?? "");
      setResponseMessage(updated.admin_response_message ?? "");
      setNotice("تم حفظ حالة طلب المؤسسة ورسالة المتابعة بنجاح.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر تحديث الطلب.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || (item && String(item.id) !== id))
    return (
      <div className={styles.skeletons}>
        <Skeleton style={{ minBlockSize: "24rem" }} />
      </div>
    );
  if (!item)
    return (
      <ErrorState
        retryLabel="إعادة المحاولة"
        title="تعذر عرض طلب المؤسسة"
        description={error || "الطلب غير موجود."}
        onRetry={() => {
          setLoading(true);
          setReloadKey((value) => value + 1);
        }}
      />
    );

  const institution = [
    ["اسم المؤسسة", item.institution_name],
    ["رقم الترخيص", item.license_number],
    ["البريد الإلكتروني", item.email],
    ["الهاتف", item.phone_number],
    ["اسم المدير التنفيذي", item.ceo_name],
    ["جوال المدير", item.ceo_mobile],
    ["واتساب", item.whatsapp_number],
    ["المدينة", item.city],
  ];
  const project = [
    [
      "نوع النشاط",
      item.activity_type_other || institutionalValue(item.activity_type),
    ],
    ["اسم المشروع", item.project_name],
    [
      "نوع المشروع",
      item.project_type_other || institutionalValue(item.project_type),
    ],
    ["مدير المشروع", item.project_manager_name],
    ["جوال مدير المشروع", item.project_manager_mobile],
    [
      "المستفيدون",
      item.beneficiaries_other || institutionalValue(item.beneficiaries),
    ],
    [
      "تكلفة المشروع",
      formatSupportAmount(
        item.project_cost,
        item.is_legacy_import,
        supportCurrency,
      ),
    ],
    [
      "المبلغ المطلوب",
      formatSupportAmount(
        item.amount_requested,
        item.is_legacy_import,
        supportCurrency,
      ),
    ],
    [
      "نطاق الدعم",
      item.support_scope === null
        ? null
        : item.support_scope === "full"
          ? "كامل"
          : "جزئي",
    ],
    ["مخرجات المشروع", item.project_outputs],
    ["الهدف الأول", item.goal_1],
    ["الهدف الثاني", item.goal_2],
    ["الهدف الثالث", item.goal_3],
    ["الهدف الرابع", item.goal_4],
    ["أهداف أخرى", item.other_goals],
  ];
  const bank = [
    ["اسم الحساب", item.account_name],
    ["اسم البنك", item.bank_name],
    ["رقم الآيبان", item.bank_account_iban],
  ];

  const received = formatSupportRequestDate(
    item.created_at,
    management.timezone,
  );
  const updated = formatSupportRequestDate(
    item.updated_at,
    management.timezone,
  );

  return (
    <main className={ws.page} dir="rtl">
      <SupportWorkspaceHeader
        kind="institutional"
        id={item.id}
        kindLabel="طلب دعم مؤسسي"
        name={item.institution_name}
        requestNumber={item.request_number}
        status={item.status}
        workflowUnknown={item.workflow_status === null}
        {...(item.storage_state ? { storageState: item.storage_state } : {})}
        backHref={"/dashboard/support-requests/institutional"}
        pdf={reportsEnabled}
        storageActions={storageEnabled}
        facts={[
          [
            "المبلغ المطلوب",
            formatSupportAmount(
              item.amount_requested,
              item.is_legacy_import,
              supportCurrency,
            ),
          ],
          [
            "تكلفة المشروع",
            formatSupportAmount(
              item.project_cost,
              item.is_legacy_import,
              supportCurrency,
            ),
          ],
          ["المشروع", item.project_name],
          ["تاريخ الاستلام", received],
          ["آخر تحديث", updated],
          ["المرفقات", `${item.available_files.length} ملف`],
        ].map(([label, value], index) => ({
          label: String(label),
          value: value as string | number | null,
          lead: index === 0,
        }))}
        onChanged={(message) => {
          setNotice(message);
          setError("");
          setReloadKey((value) => value + 1);
        }}
      />
      {notice && (
        <p className={styles.successNotice} role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className={styles.errorNotice} role="alert">
          {error}
        </p>
      )}
      <SupportWorkspaceLayout
        main={
          <>
            <SupportSectionNav
              sections={[
                { id: "sec-institution", label: "المؤسسة" },
                { id: "sec-project", label: "المشروع والدعم" },
                { id: "sec-bank", label: "البنك" },
                {
                  id: "support-attachments",
                  label: "المرفقات",
                  count: item.available_files.length,
                },
              ]}
            />
            <DetailsCard
              id="sec-institution"
              title="بيانات المؤسسة"
              items={institution}
            />
            <DetailsCard
              id="sec-project"
              title="المشروع والدعم المطلوب"
              items={project}
            />
            <DetailsCard id="sec-bank" title="البيانات البنكية" items={bank} />
            <SupportAttachments
              files={item.available_files}
              hrefFor={(field) =>
                `/api/support-requests/institutional/${item.id}/files/${field}`
              }
            />
            <PreviousSupportRequests
              key={item.id}
              kind="institutional"
              id={item.id}
              timezone={management.timezone}
            />
            <SupportOperationReceiptPanel
              kind="institutional"
              id={item.id}
              email={item.email}
              status={
                requestStorage(item.status, item.storage_state) === "trashed"
                  ? "deleted"
                  : item.status
              }
            />
          </>
        }
        aside={
          <>
            <section className={`${ws.panel} ${ws.review}`}>
              <h2 id="support-review" tabIndex={-1}>
                مراجعة الطلب
              </h2>
              <p className={ws.reviewCaption}>
                اختر الحالة واكتب رسالة المتابعة التي تظهر عند الاستعلام عن
                الطلب.
              </p>
              {item.workflow_status === null && (
                <p>
                  قرار المعالجة قبل الأرشفة التاريخية غير موثق. لن يُفترض
                  تلقائيًا.
                </p>
              )}
              <form onSubmit={(event) => void submit(event)}>
                <label>
                  <span>الحالة</span>
                  <Select
                    className={styles.statusSelect}
                    listboxClassName={styles.statusSelectMenu}
                    value={status}
                    disabled={
                      saving ||
                      requestStorage(item.status, item.storage_state) ===
                        "trashed"
                    }
                    options={statusOptions}
                    aria-label="حالة طلب المؤسسة"
                    onValueChange={(value) =>
                      setStatus(value as SupportRequestStatus)
                    }
                  />
                </label>
                {status === "rejected" && (
                  <label>
                    <span>سبب الرفض *</span>
                    <textarea
                      className="ui-textarea"
                      rows={4}
                      value={rejectionReason}
                      disabled={
                        saving ||
                        requestStorage(item.status, item.storage_state) ===
                          "trashed"
                      }
                      onChange={(event) =>
                        setRejectionReason(event.target.value)
                      }
                    />
                  </label>
                )}
                <label>
                  <span>رسالة للمستفيد</span>
                  <textarea
                    className="ui-textarea"
                    rows={5}
                    value={responseMessage}
                    disabled={
                      saving ||
                      requestStorage(item.status, item.storage_state) ===
                        "trashed"
                    }
                    placeholder="تظهر للمؤسسة عند الاستعلام عن الطلب"
                    onChange={(event) => setResponseMessage(event.target.value)}
                  />
                </label>
                <Button
                  type="submit"
                  loading={saving}
                  disabled={
                    saving ||
                    requestStorage(item.status, item.storage_state) ===
                      "trashed"
                  }
                >
                  حفظ التحديث
                </Button>
              </form>
            </section>
            <SupportTimelineCard
              received={received}
              updated={updated}
              {...(item.history ? { events: item.history } : {})}
              timeZone={management.timezone}
            />
          </>
        }
      />
    </main>
  );
}
