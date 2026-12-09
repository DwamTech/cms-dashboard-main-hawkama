"use client";
import { notifyRequestActivityChanged } from "@/features/request-activity/request-activity.client";

import type {
  SupportRequestDetail,
  InstitutionalSupportRequestPage,
  InstitutionalSupportRequestDetail,
  SupportRequestPage,
  SupportRequestQuery,
  SupportRequestUpdate,
} from "./support-requests.contracts";
import { normalizeSupportRequestQuery } from "./support-requests.contracts";

type Failure = {
  success: false;
  error?: { fieldErrors?: Record<string, string[]> };
};

export class SupportRequestClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(errorMessage(status));
    this.name = "SupportRequestClientError";
  }
}

function errorMessage(status: number): string {
  if (status === 401) return "انتهت الجلسة. سجّل الدخول مرة أخرى.";
  if (status === 403) return "ليست لديك صلاحية إدارة طلبات الدعم.";
  if (status === 404) return "طلب الدعم غير موجود.";
  if (status === 409) return "تغيرت حالة الطلب. حدّث الصفحة وأعد المحاولة.";
  if (status === 422) return "البيانات المرسلة غير صالحة.";
  if (status >= 500) return "خدمة طلبات الدعم غير متاحة الآن.";
  return "تعذر إكمال العملية.";
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { ...options, credentials: "same-origin" });
  } catch {
    throw new SupportRequestClientError(503);
  }
  const payload = (await response.json().catch(() => null)) as
    { success: true; data: T } | Failure | null;
  if (!response.ok || !payload || payload.success !== true) {
    const failure = payload as Failure | null;
    throw new SupportRequestClientError(
      response.status,
      failure?.error?.fieldErrors,
    );
  }
  if (options?.method && options.method !== "GET")
    notifyRequestActivityChanged();
  return payload.data;
}

export function listSupportRequests(
  query: SupportRequestQuery,
  signal?: AbortSignal,
): Promise<SupportRequestPage> {
  const normalized = normalizeSupportRequestQuery(query);
  const params = new URLSearchParams({
    page: String(normalized.page),
    per_page: String(normalized.per_page),
  });
  if (normalized.storage_state)
    params.set("storage_state", normalized.storage_state);
  if (normalized.status) params.set("status", normalized.status);
  if (normalized.search) params.set("search", normalized.search);
  if (normalized.date_from) params.set("date_from", normalized.date_from);
  if (normalized.date_to) params.set("date_to", normalized.date_to);
  return request(`/api/support-requests?${params}`, {
    ...(signal ? { signal } : {}),
  });
}

export function listInstitutionalSupportRequests(
  query: SupportRequestQuery,
  signal?: AbortSignal,
): Promise<InstitutionalSupportRequestPage> {
  const normalized = normalizeSupportRequestQuery(query);
  const params = new URLSearchParams({
    page: String(normalized.page),
    per_page: String(normalized.per_page),
  });
  if (normalized.storage_state)
    params.set("storage_state", normalized.storage_state);
  if (normalized.status) params.set("status", normalized.status);
  if (normalized.search) params.set("search", normalized.search);
  if (normalized.date_from) params.set("date_from", normalized.date_from);
  if (normalized.date_to) params.set("date_to", normalized.date_to);
  return request(`/api/support-requests/institutional?${params}`, {
    ...(signal ? { signal } : {}),
  });
}

export function getInstitutionalSupportRequest(
  id: string,
  signal?: AbortSignal,
): Promise<InstitutionalSupportRequestDetail> {
  return request(
    `/api/support-requests/institutional/${encodeURIComponent(id)}`,
    {
      ...(signal ? { signal } : {}),
    },
  );
}

export function updateInstitutionalSupportRequest(
  id: string,
  values: SupportRequestUpdate,
): Promise<InstitutionalSupportRequestDetail> {
  return request(
    `/api/support-requests/institutional/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(values),
    },
  );
}

export function getSupportRequest(
  id: string,
  signal?: AbortSignal,
): Promise<SupportRequestDetail> {
  return request(`/api/support-requests/${encodeURIComponent(id)}`, {
    ...(signal ? { signal } : {}),
  });
}

export function updateSupportRequest(
  id: string,
  values: SupportRequestUpdate,
): Promise<SupportRequestDetail> {
  return request(`/api/support-requests/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(values),
  });
}
