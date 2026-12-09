import { createBackendUrl } from "@/core/api/laravel-url";
import { isSameOriginMutation } from "@/server/security/same-origin-request";
import {
  creationFormSchema,
  creationResultSchema,
  creationStepResultSchema,
  MAX_CREATION_BYTES,
} from "./admin-create-contracts";

const headers = { "cache-control": "private, no-store", vary: "Cookie" };
const fail = (status: number) =>
  Response.json(
    {
      success: false,
      error: "تعذر إتمام الطلب. تحقق من الصلاحيات والاتصال قبل إعادة المحاولة.",
    },
    { status, headers },
  );
export async function proxyAdminCreation(
  request: Request,
  kind: string,
  action: string,
  token: string | undefined,
  deps: { backendApiUrl: string | undefined; fetch: typeof fetch },
) {
  if (!token) return fail(401);
  if (!["individual", "institutional"].includes(kind)) return fail(404);
  const schema = request.method === "GET" && action === "schema";
  const read =
    request.method === "GET" &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
      action,
    );
  const validateStep = request.method === "POST" && action === "validate-step";
  const write = request.method === "POST" && (action === "" || validateStep);
  if (!schema && !read && !write) return fail(404);
  if (write && !isSameOriginMutation(request)) return fail(403);
  if (!deps.backendApiUrl) return fail(503);
  let body: ReadableStream<Uint8Array> | undefined;
  const limit = MAX_CREATION_BYTES + 2 * 1024 * 1024; // Multipart overhead; below existing 110 MB Next proxy limit.
  let tooLarge = false;
  const abort = new AbortController();
  let deadline = false;
  const timer = setTimeout(() => {
    deadline = true;
    abort.abort();
  }, 90_000);
  try {
    if (write) {
      const contentType = request.headers.get("content-type") ?? "";
      if (!/^multipart\/form-data;\s*boundary=/i.test(contentType))
        return fail(415);
      const length = request.headers.get("content-length");
      if (length && (!/^\d+$/.test(length) || Number(length) > limit))
        return fail(413);
      if (!request.body) return fail(400);
      let bytes = 0;
      body = request.body.pipeThrough(
        new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, controller) {
            bytes += chunk.byteLength;
            if (bytes > limit) {
              tooLarge = true;
              abort.abort();
              controller.error(new Error("UPLOAD_LIMIT"));
            } else controller.enqueue(chunk);
          },
        }),
      );
    }
    const upstream = await deps.fetch(
      createBackendUrl(
        deps.backendApiUrl,
        `/admin/support-request-creation/${kind}${action ? `/${action}` : ""}`,
      ),
      {
        method: request.method,
        headers: {
          authorization: `Bearer ${token}`,
          accept: "application/json",
          ...(write
            ? { "content-type": request.headers.get("content-type")! }
            : {}),
        },
        ...(body ? { body, duplex: "half" } : {}),
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.any([request.signal, abort.signal]),
      } as RequestInit,
    );
    if (upstream.status === 422) {
      const payload = await upstream.json().catch(() => null);
      const errors: Record<string, string[]> = {};
      if (payload && typeof payload.errors === "object" && payload.errors)
        for (const [key, messages] of Object.entries(payload.errors)) {
          if (/^[a-z][a-z0-9_]{0,80}$/.test(key) && Array.isArray(messages))
            errors[key] = messages
              .filter((value): value is string => typeof value === "string")
              .map((value) => value.slice(0, 500));
        }
      return Response.json(
        { success: false, errors },
        { status: 422, headers },
      );
    }
    if (!upstream.ok)
      return fail(
        [401, 403, 404, 409, 413, 429, 503].includes(upstream.status)
          ? upstream.status
          : 502,
      );
    const parsed = (
      schema
        ? creationFormSchema
        : validateStep
          ? creationStepResultSchema
          : creationResultSchema
    ).safeParse(await upstream.json().catch(() => null));
    if (!parsed.success || parsed.data.kind !== kind) return fail(502);
    return Response.json(
      { success: true, data: parsed.data },
      { status: upstream.status, headers },
    );
  } catch {
    return fail(tooLarge ? 413 : deadline ? 504 : 502);
  } finally {
    clearTimeout(timer);
  }
}
