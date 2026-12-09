import { z } from "zod";
import { createBackendUrl } from "@/core/api/laravel-url";

export const operationReceiptSchema = z.object({
  id: z.number().int().positive(),
  label: z.literal("إيصال العملية"),
  mail_state: z.enum([
    "pending",
    "unavailable",
    "missing_recipient",
    "sending",
    "sent",
    "failed",
    "uncertain",
    "superseded",
  ]),
  created_at: z.string().nullable(),
  sent_at: z.string().nullable(),
});
export type OperationReceipt = z.infer<typeof operationReceiptSchema>;
const payloadSchema = z.object({ receipt: operationReceiptSchema.nullable() });
const LIMIT = 6 * 1024 * 1024;
const headers = {
  "cache-control": "private, no-store, max-age=0",
  vary: "Cookie",
};
const failure = (status: number) =>
  Response.json(
    { success: false, error: { code: "RECEIPT_UNAVAILABLE" } },
    { status, headers },
  );

type Dependencies = {
  backendApiUrl: string | undefined;
  fetch: typeof globalThis.fetch;
};

export async function proxyOperationReceipt(
  request: Request,
  kind: string,
  id: string,
  token: string | undefined,
  dependencies: Dependencies,
  file = false,
): Promise<Response> {
  if (!token) return failure(401);
  if (!/^[1-9]\d*$/.test(id) || !["individual", "institutional"].includes(kind))
    return failure(404);
  if (!dependencies.backendApiUrl) return failure(503);
  if (
    !["GET", "POST"].includes(request.method) ||
    (file && request.method !== "GET")
  )
    return failure(405);
  let body: FormData | undefined;
  if (request.method === "POST") {
    if (
      !request.headers
        .get("content-type")
        ?.toLowerCase()
        .startsWith("multipart/form-data;")
    )
      return failure(415);
    const length = request.headers.get("content-length");
    if (length && (!/^\d+$/.test(length) || Number(length) > LIMIT))
      return failure(413);
    const reader = request.body?.getReader();
    if (!reader) return failure(400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    let timedOut = false;
    const cancel = () => {
      void reader.cancel().catch(() => undefined);
    };
    const deadline = setTimeout(() => {
      timedOut = true;
      cancel();
    }, 30_000);
    request.signal.addEventListener("abort", cancel, { once: true });
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        size += chunk.value.byteLength;
        if (size > LIMIT) {
          await reader.cancel();
          return failure(413);
        }
        chunks.push(chunk.value);
      }
      if (timedOut || request.signal.aborted) return failure(408);
      const raw = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        raw.set(chunk, offset);
        offset += chunk.byteLength;
      }
      body = await new Request(request.url, {
        method: "POST",
        headers: { "content-type": request.headers.get("content-type")! },
        body: raw,
      }).formData();
      const upload = body.get("receipt");
      if (
        !(upload instanceof File) ||
        upload.size === 0 ||
        upload.size > 5 * 1024 * 1024
      )
        return failure(422);
      // Drop arbitrary/mass-assignment fields at this boundary.
      const selected = new FormData();
      selected.set("receipt", upload);
      const email = body.get("recipient_email");
      if (typeof email === "string") selected.set("recipient_email", email);
      body = selected;
    } catch {
      return failure(timedOut ? 408 : 400);
    } finally {
      clearTimeout(deadline);
      request.signal.removeEventListener("abort", cancel);
    }
  }
  let upstream: Response;
  try {
    const url = createBackendUrl(
      dependencies.backendApiUrl,
      `/admin/support-operation-receipts/${kind}/${id}${file ? "/file" : ""}`,
    );
    upstream = await dependencies.fetch(url, {
      method: request.method,
      headers: {
        authorization: `Bearer ${token}`,
        accept: file
          ? "application/pdf,image/png,image/jpeg"
          : "application/json",
      },
      ...(body ? { body } : {}),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]),
    });
  } catch {
    return failure(502);
  }
  if (!upstream.ok)
    return failure(
      [401, 403, 404, 409, 413, 422, 503].includes(upstream.status)
        ? upstream.status
        : 502,
    );
  if (file) {
    const mime = upstream.headers.get("content-type")?.split(";")[0]?.trim();
    if (
      !upstream.body ||
      !mime ||
      !["application/pdf", "image/png", "image/jpeg"].includes(mime)
    )
      return failure(502);
    return new Response(upstream.body, {
      headers: {
        ...headers,
        "content-type": mime,
        "content-disposition": `attachment; filename="operation-receipt.${mime === "application/pdf" ? "pdf" : mime === "image/png" ? "png" : "jpg"}"`,
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; sandbox",
        "referrer-policy": "no-referrer",
      },
    });
  }
  const parsed = payloadSchema.safeParse(
    await upstream.json().catch(() => null),
  );
  if (!parsed.success) return failure(502);
  return Response.json(
    { success: true, data: parsed.data },
    { status: upstream.status, headers },
  );
}
