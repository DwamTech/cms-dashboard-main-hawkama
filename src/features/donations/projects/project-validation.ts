export const projectFields = {
  reference: { id: "project-reference", label: "مرجع المشروع" },
  title: { id: "project-title", label: "عنوان المشروع" },
  short_description: {
    id: "project-short_description",
    label: "الوصف المختصر",
  },
  description: { id: "project-description", label: "الوصف الكامل" },
  country_code: { id: "project-country_code", label: "الدولة" },
  beneficiary_count: {
    id: "project-beneficiary_count",
    label: "عدد المستفيدين",
  },
  target_amount: { id: "project-target_amount", label: "المبلغ المستهدف" },
  donation_project_category_id: { id: "project-category", label: "التصنيف" },
  acceptance_starts_at: { id: "project-start", label: "بداية قبول التبرعات" },
  acceptance_ends_at: { id: "project-end", label: "نهاية قبول التبرعات" },
} as const;
export type ProjectField = keyof typeof projectFields;
export type ProjectIssue = { field: ProjectField | null; message: string };
const translations: Record<string, string> = {
  "A current acceptance period is required.":
    "النشر يتطلب فترة تبرعات صحيحة: حدد بداية القبول ونهاية لاحقة لها، على أن تكون النهاية في المستقبل.",
  "Invalid project transition.":
    "حالة المشروع الحالية لا تسمح بهذا الإجراء. راجع الحالة ثم اختر إجراءً متاحًا.",
  "Unresolved reservations prevent this transition.":
    "لا يمكن إغلاق أو أرشفة المشروع قبل حسم الحجوزات المعلّقة. راجع العمليات المالية المرتبطة بالمشروع.",
  "Target is immutable after financial activity.":
    "لا يمكن تغيير المبلغ المستهدف بعد وجود تبرعات أو حجوزات مرتبطة بالمشروع.",
  "The selected category is unavailable.":
    "التصنيف المحدد غير متاح. اختر تصنيفًا نشطًا.",
  "Invalid ISO 3166-1 alpha-2 code.":
    "أدخل رمز دولة صحيحًا من حرفين، مثل EG أو SA.",
  "Invalid monetary amount.":
    "أدخل مبلغًا صحيحًا وفق عدد المنازل العشرية للعملة.",
  "Amount must be positive.": "المبلغ المستهدف يجب أن يكون أكبر من صفر.",
  "Amount is too large.": "المبلغ المستهدف أكبر من الحد المسموح.",
};
export function projectIssues(
  errors: Record<string, string[]>,
  project?: { acceptance_starts_at: string | null },
): ProjectIssue[] {
  return Object.entries(errors).flatMap(([key, messages]) =>
    messages.map((message) => {
      let field: ProjectField | null = Object.hasOwn(projectFields, key)
        ? (key as ProjectField)
        : null;
      if (message === "A current acceptance period is required.")
        field = project?.acceptance_starts_at
          ? "acceptance_ends_at"
          : "acceptance_starts_at";
      return {
        field,
        message:
          translations[message] ??
          (/[\u0600-\u06ff]/.test(message)
            ? message
            : field
              ? `راجع حقل «${projectFields[field].label}» وأكمل بياناته بشكل صحيح.`
              : "تعذر تنفيذ الإجراء بالبيانات الحالية. راجع حالة المشروع والعمليات المرتبطة به."),
      };
    }),
  );
}
export function focusProjectField(field: ProjectField) {
  const element = document.getElementById(projectFields[field].id);
  if (!(element instanceof HTMLElement) || element.matches(":disabled"))
    return false;
  element.focus({ preventScroll: true });
  element.scrollIntoView({
    block: "center",
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
  return true;
}
