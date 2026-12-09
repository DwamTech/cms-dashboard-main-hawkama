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
  getSupportRequest,
  updateSupportRequest,
} from "../support-requests.client";
import {
  formatSupportAmount,
  formatSupportRequestDate,
  supportRequestAllStatuses,
  supportRequestStatusLabels,
  type SupportRequestDetail,
  type SupportRequestStatus,
} from "../support-requests.contracts";
import styles from "./support-requests.module.css";

const arabicValueLabels: Record<string, string> = {
  own: "ملك",
  owned: "ملك",
  rent: "إيجار",
  rented: "إيجار",
  waqf: "وقف",
  aqeeda: "عقدي",
  sunna: "سنة وحديث",
  fiqh: "فقهي",
  fikri: "فكري",
  bar: "على أوجه البر العامة",
  poor: "الفقراء",
  orphans: "الأيتام",
  dawah: "الدعوة",
  quran: "القرآن وتعليمه",
  udhiyah: "الأضاحي",
  education: "التعليم",
  mosques: "المساجد",
  other: "غير ذلك",
  manama: "المنامة",
  muharraq: "المحرق",
  riffa: "الرفاع",
  "hamad town": "مدينة حمد",
  "isa town": "مدينة عيسى",
  sitra: "سترة",
  budaiya: "البديع",
  jidhafs: "جدحفص",
  aali: "عالي",
  "a'ali": "عالي",
  sanabis: "السنابس",
  seef: "السيف",
  tubli: "توبلي",
  saar: "سار",
  cairo: "القاهرة",
  riyadh: "الرياض",
};

const statusDescriptions: Record<SupportRequestStatus, string> = {
  pending: "طلب جديد لم تبدأ مراجعته بعد",
  waiting_for_documents: "بانتظار استكمال مستندات المستفيد",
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

function arabicValue(value: string | null): string | null {
  if (!value) return value;

  return arabicValueLabels[value.trim().toLowerCase()] ?? value;
}

export function SupportRequestDetailView({
  id,
  backHref = "/dashboard/support-requests",
}: {
  id: string;
  backHref?: string;
}) {
  const management = useSupportManagement();
  const reportsEnabled = management.reports;
  const storageEnabled = management.storage;
  const supportCurrency = management.currency;
  const [item, setItem] = useState<SupportRequestDetail>();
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
    void getSupportRequest(id, controller.signal)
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
      const updated = await updateSupportRequest(id, {
        status,
        rejection_reason: status === "rejected" ? rejectionReason.trim() : null,
        admin_response_message: responseMessage.trim() || null,
      });
      setItem(updated);
      setStatus(updated.status);
      setRejectionReason(updated.rejection_reason ?? "");
      setResponseMessage(updated.admin_response_message ?? "");
      setNotice("تم حفظ حالة الطلب ورسالة المتابعة بنجاح.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تعذر تحديث الطلب.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || (item && String(item.id) !== id))
    return (
      <div className={styles.skeletons}>
        <Skeleton style={{ minBlockSize: "12rem" }} />
        <Skeleton style={{ minBlockSize: "24rem" }} />
      </div>
    );
  if (!item)
    return (
      <ErrorState
        retryLabel="إعادة المحاولة"
        title="تعذر عرض الطلب"
        description={error || "الطلب غير موجود."}
        onRetry={() => {
          setLoading(true);
          setReloadKey((value) => value + 1);
        }}
      />
    );

  const personal = [
    ["الاسم", item.full_name],
    ["رقم الهوية", item.national_id],
    ["الجنس", item.gender === "male" ? "ذكر" : "أنثى"],
    ["الجنسية", item.nationality],
    ["المنطقة", item.region],
    ["العنوان بالتفصيل", item.detailed_address],
    ["المدينة", arabicValue(item.city)],
    ["نوع السكن", item.housing_type_other || arabicValue(item.housing_type)],
    ["تاريخ الميلاد", item.birth_date?.split("T")[0] ?? null],
    ["انتهاء الهوية", item.identity_expiry_date?.split("T")[0] ?? null],
  ];
  const contact = [
    ["الهاتف", item.phone_number],
    [
      "متاح عبر واتساب",
      item.is_whatsapp_available === null
        ? null
        : item.is_whatsapp_available
          ? "نعم"
          : "لا",
    ],
    ["واتساب", item.whatsapp_number],
    ["البريد الإلكتروني", item.email],
  ];
  const support = [
    [
      "النشاط العلمي",
      item.scientific_activity_other || arabicValue(item.scientific_activity),
    ],
    ["جهة العمل", item.workplace],
    [
      "نطاق الدعم",
      item.support_scope === null
        ? null
        : item.support_scope === "full"
          ? "كامل"
          : "جزئي",
    ],
    ["نوع الدعم", item.support_type_other || arabicValue(item.support_type)],
    [
      "المبلغ المطلوب",
      formatSupportAmount(
        item.amount_requested,
        item.is_legacy_import,
        supportCurrency,
      ),
    ],
    [
      "يوجد دخل",
      item.has_income === null ? null : item.has_income ? "نعم" : "لا",
    ],
    ["مصدر الدخل", item.income_source],
    ["مصادر دخل الأسرة", item.income_sources],
    [
      "إجمالي مصادر الدخل",
      item.total_household_income === null
        ? null
        : formatSupportAmount(
            item.total_household_income,
            item.is_legacy_import,
            supportCurrency,
          ),
    ],
    [
      "الحالة الاجتماعية",
      item.marital_status === null
        ? null
        : item.marital_status === "married"
          ? "متزوج"
          : "أعزب",
    ],
    ["عدد أفراد الأسرة", item.family_members_count],
  ];
  const bank = [
    ["اسم البنك", item.bank_name],
    ["رقم الحساب", item.bank_account_number],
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
        kind="individual"
        id={item.id}
        kindLabel="طلب دعم فردي"
        name={item.full_name}
        requestNumber={item.request_number}
        status={item.status}
        workflowUnknown={item.workflow_status === null}
        {...(item.storage_state ? { storageState: item.storage_state } : {})}
        backHref={backHref}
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
            "نوع الدعم",
            item.support_type_other || arabicValue(item.support_type),
          ],
          [
            "نطاق الدعم",
            item.support_scope === null
              ? null
              : item.support_scope === "full"
                ? "كامل"
                : "جزئي",
          ],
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
                { id: "sec-personal", label: "البيانات الشخصية" },
                { id: "sec-contact", label: "التواصل" },
                { id: "sec-support", label: "الدعم والدخل" },
                { id: "sec-bank", label: "البنك" },
                { id: "sec-notes", label: "الملاحظات" },
                {
                  id: "support-attachments",
                  label: "المرفقات",
                  count: item.available_files.length,
                },
              ]}
            />
            <DetailsCard
              id="sec-personal"
              title="البيانات الشخصية"
              items={personal}
            />
            <DetailsCard
              id="sec-contact"
              title="بيانات التواصل"
              items={contact}
            />
            <DetailsCard
              id="sec-support"
              title="تفاصيل الدعم والدخل"
              items={support}
            />
            <DetailsCard id="sec-bank" title="البيانات البنكية" items={bank} />
            <DetailsCard
              id="sec-notes"
              title="ملاحظات مقدم الطلب"
              items={[["ملاحظات مقدم الطلب", item.additional_notes]]}
            />
            <SupportAttachments
              files={item.available_files}
              hrefFor={(field) =>
                `/api/support-requests/${item.id}/files/${field}`
              }
            />
            <PreviousSupportRequests
              key={item.id}
              kind="individual"
              id={item.id}
              timezone={management.timezone}
            />
            <SupportOperationReceiptPanel
              kind="individual"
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
                    aria-label="حالة الطلب"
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
                    placeholder="تظهر للمستفيد عند الاستعلام عن الطلب"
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
