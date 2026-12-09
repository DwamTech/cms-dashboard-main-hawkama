import type { ServerApiClient } from "@/core/api/server-api-client.core";
import {
  governancePageSchema,
  governanceDocumentSchema,
  isGovernanceType,
} from "./governance.contracts";
import { z } from "zod";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

export async function governanceBff(
  request: Request,
  type: string,
  id: string | undefined,
  token: string | undefined,
  enabled: boolean,
  client: ServerApiClient,
): Promise<Response> {
  const fail = (status: number, message: string) =>
    Response.json(
      { success: false, error: { message } },
      { status, headers: { "cache-control": "no-store" } },
    );
  if (
    !enabled ||
    !isGovernanceType(type) ||
    (id !== undefined && !/^[1-9]\d*$/.test(id))
  )
    return fail(404, "المستند غير متاح.");
  if (!token) return fail(401, "يرجى تسجيل الدخول.");
  const mutation = request.method !== "GET";
  if (mutation && !isSameOriginMutation(request))
    return fail(403, "مصدر الطلب غير مسموح.");
  const query: Record<string, string> = { governance_type: type };
  const url = new URL(request.url);
  for (const key of [
    "page",
    "per_page",
    "search",
    "is_published",
    "report_year",
  ]) {
    const value = url.searchParams.get(key);
    if (value !== null) query[key] = value;
  }
  let body: FormData | undefined;
  if (["POST", "PUT"].includes(request.method)) {
    if (Number(request.headers.get("content-length")) > 22 * 1024 * 1024)
      return fail(413, "حجم الملف أكبر من المسموح.");
    let tooLarge = false;
    const reader = request.body?.getReader();
    if (!reader) return fail(422, "بيانات النموذج مطلوبة.");
    let bytes = 0;
    const limited = new ReadableStream<Uint8Array>({
      async pull(controller) {
        const chunk = await reader.read();
        if (chunk.done) {
          controller.close();
          return;
        }
        bytes += chunk.value.byteLength;
        if (bytes > 22 * 1024 * 1024) {
          tooLarge = true;
          await reader.cancel();
          controller.error(new Error("UPLOAD_LIMIT"));
          return;
        }
        controller.enqueue(chunk.value);
      },
      cancel: () => reader.cancel(),
    });
    try {
      body = await new Response(limited, {
        headers: { "content-type": request.headers.get("content-type") ?? "" },
      }).formData();
    } catch {
      return fail(
        tooLarge ? 413 : 422,
        tooLarge ? "حجم الملف أكبر من المسموح." : "تعذّر قراءة بيانات النموذج.",
      );
    }
    // Never accept caller-selected paths, override verbs or document categories.
    const allowed = new Set([
      "title",
      "description",
      "is_published",
      "published_at",
      "report_year",
      "sort_order",
      "file_path",
    ]);
    for (const key of [...body.keys()]) if (!allowed.has(key)) body.delete(key);
    body.set("governance_type", type);
  }
  const result = await client.request<unknown>(
    `/admin/documents${id ? `/${id}` : ""}`,
    {
      method: request.method as "GET" | "POST" | "PUT" | "DELETE",
      query,
      authorization: `Bearer ${token}`,
      ...(body
        ? {
            body,
            ...(request.method === "PUT"
              ? { multipartMethodOverride: "PUT" as const }
              : {}),
          }
        : {}),
      responseSchema:
        request.method === "GET"
          ? governancePageSchema
          : request.method === "DELETE"
            ? z.object({ message: z.string() })
            : z.object({ data: governanceDocumentSchema }),
      cache: "no-store",
      timeoutMs: 60_000,
    },
  );
  return Response.json(result, {
    status: result.success
      ? request.method === "POST"
        ? 201
        : 200
      : (result.error.status ?? 502),
    headers: { "cache-control": "private, no-store", vary: "Cookie" },
  });
}
