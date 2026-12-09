"use client";

import type {
  SubjectIndex,
  SubjectIndexItem,
  LibraryIndexType,
} from "../domain/subject-indexes.contracts";

type ApiFailure = {
  success: false;
  error?: { message?: string; fieldErrors?: Record<string, string[]> };
};

export class SubjectIndexesClientError extends Error {
  constructor(
    public readonly status: number,
    message?: string,
    public readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(
      status === 409
        ? subjectIndexesErrorMessage(status)
        : (message || subjectIndexesErrorMessage(status)),
    );
    this.name = "SubjectIndexesClientError";
  }
}

export function subjectIndexesErrorMessage(status: number): string {
  if (status === 401) return "انتهت الجلسة. سجّل الدخول مرة أخرى.";
  if (status === 403) return "لا تملك صلاحية تنفيذ هذا الإجراء.";
  if (status === 404) return "السجل غير موجود أو أن الوحدة غير متاح.";
  if (status === 409)
    return "لا يمكن حذف الفهرس لأنه يحتوي على عناصر. احذف العناصر أولاً.";
  if (status === 422) return "راجع البيانات المدخلة ثم حاول مرة أخرى.";
  if (status >= 500) return "الخدمة غير متاحة الآن. حاول مرة أخرى لاحقاً.";
  return "تعذر إكمال العملية.";
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      credentials: "same-origin",
      headers: { ...(options?.body instanceof FormData ? {} : { "content-type": "application/json" }), ...options?.headers },
    });
  } catch {
    throw new SubjectIndexesClientError(503);
  }
  const payload = (await response.json().catch(() => null)) as
    { success: true; data: T } | ApiFailure | null;
  if (!response.ok || !payload || payload.success !== true) {
    const failure = payload as ApiFailure | null;
    throw new SubjectIndexesClientError(
      response.status,
      failure?.error?.message,
      failure?.error?.fieldErrors,
    );
  }
  return payload.data;
}

export function createSubjectIndex(
  payload: Omit<SubjectIndex, "id" | "created_at" | "updated_at" | "pdf_url" | "word_url">,
) {
  return request<SubjectIndex>(`/api/library-subject-indexes?type=${payload.type}`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateSubjectIndex(
  id: number | string,
  payload: Pick<
    SubjectIndex,
    "number" | "code" | "subject" | "title_count" | "volume_count" | "cover_count"
  >,
  type: LibraryIndexType = "subject_index",
) {
  return request<SubjectIndex>(
    `/api/library-subject-indexes/${encodeURIComponent(String(id))}?type=${type}`,
    { method: "PATCH", body: JSON.stringify(payload) },
  );
}

export function uploadSubjectIndexPdf(id: number | string, file: File, type: LibraryIndexType) {
  const form = new FormData();
  form.set("pdf", file);
  return request<SubjectIndex>(`/api/library-subject-indexes/${encodeURIComponent(String(id))}/pdf?type=${type}`, {
    method: "POST",
    body: form,
  });
}

export function deleteSubjectIndexPdf(id: number | string, type: LibraryIndexType) {
  return request<SubjectIndex>(`/api/library-subject-indexes/${encodeURIComponent(String(id))}/pdf?type=${type}`, {
    method: "DELETE",
  });
}

export function uploadSubjectIndexWord(id: number | string, file: File, type: LibraryIndexType) {
  const form = new FormData();
  form.set("word", file);
  return request<SubjectIndex>(`/api/library-subject-indexes/${encodeURIComponent(String(id))}/word?type=${type}`, {
    method: "POST",
    body: form,
  });
}

export function deleteSubjectIndexWord(id: number | string, type: LibraryIndexType) {
  return request<SubjectIndex>(`/api/library-subject-indexes/${encodeURIComponent(String(id))}/word?type=${type}`, {
    method: "DELETE",
  });
}

export function deleteSubjectIndex(id: number | string, type: LibraryIndexType = "subject_index") {
  return request<{ data: { id: number } }>(
    `/api/library-subject-indexes/${encodeURIComponent(String(id))}?type=${type}`,
    { method: "DELETE" },
  );
}

export function createSubjectIndexItem(
  subjectIndexId: number | string,
  payload: Omit<SubjectIndexItem, "id" | "created_at" | "updated_at">,
  type: LibraryIndexType = "subject_index",
) {
  return request<SubjectIndexItem>(
    `/api/library-subject-indexes/${encodeURIComponent(String(subjectIndexId))}/items?type=${type}`,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export function updateSubjectIndexItem(
  subjectIndexId: number | string,
  itemId: number | string,
  payload: Omit<SubjectIndexItem, "id" | "created_at" | "updated_at">,
  type: LibraryIndexType = "subject_index",
) {
  return request<SubjectIndexItem>(
    `/api/library-subject-indexes/${encodeURIComponent(String(subjectIndexId))}/items/${encodeURIComponent(String(itemId))}?type=${type}`,
    { method: "PATCH", body: JSON.stringify(payload) },
  );
}

export function deleteSubjectIndexItem(
  subjectIndexId: number | string,
  itemId: number | string,
  type: LibraryIndexType = "subject_index",
) {
  return request<{ data: { id: number } }>(
    `/api/library-subject-indexes/${encodeURIComponent(String(subjectIndexId))}/items/${encodeURIComponent(String(itemId))}?type=${type}`,
    { method: "DELETE" },
  );
}
