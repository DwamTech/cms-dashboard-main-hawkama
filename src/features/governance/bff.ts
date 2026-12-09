import "server-only";
import { governancePagesAvailable, sectionPagesAvailable } from "./dynamic.server";
import { z } from "zod";
import { serverApiClient } from "@/core/api/server-api-client";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";
import { pageSchema, pagesSchema } from "./contracts";

export async function governanceRequest(
  request: Request,
  id?: string,
  section?: string,
) {
  const available = section ? await sectionPagesAvailable(section) : await governancePagesAvailable();
  if (!available) return new Response(null, { status: 404 });
  const token = createAuthBffRequestContext(request).token;
  if (!token)
    return Response.json(
      { success: false, error: { message: "انتهت الجلسة." } },
      { status: 401 },
    );
  if (request.method !== "GET" && !isSameOriginMutation(request))
    return Response.json(
      { success: false, error: { message: "طلب غير مسموح." } },
      { status: 403 },
    );
  if (id && id !== "assets" && !/^[1-9]\d*$/.test(id))
    return new Response(null, { status: 404 });
  const method = request.method as "GET" | "POST" | "PATCH" | "DELETE";
  let body: unknown;
  if (method === "POST" || method === "PATCH") {
    try {
      // A video chunk is at most 64 MiB; retain a hard bound for multipart overhead.
      const limit = id === "assets" ? 66 * 1024 * 1024 : 12 * 1024 * 1024;
      const reader = request.body?.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      if (reader) {
        while (true) {
          const part = await reader.read();
          if (part.done) break;
          size += part.value.byteLength;
          if (size > limit) {
            await reader.cancel();
            return Response.json(
              {
                success: false,
                error: { message: "حجم الطلب أكبر من الحد المسموح." },
              },
              { status: 413 },
            );
          }
          chunks.push(part.value);
        }
      }
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
      const parsed = new Response(bytes, {
        headers: {
          "content-type":
            request.headers.get("content-type") || "application/json",
        },
      });
      body = id === "assets" ? await parsed.formData() : await parsed.json();
    } catch {
      return Response.json(
        { success: false, error: { message: "بيانات غير صالحة." } },
        { status: 400 },
      );
    }
  }
  const schema: z.ZodType<unknown> =
    id === "assets"
      ? z.object({ data: z.union([
          z.object({ url: z.string().url() }),
          z.object({ pending: z.literal(true), received: z.number().int(), total: z.number().int() }),
        ]) })
      : method === "DELETE"
        ? z.object({ data: z.object({ deleted: z.boolean() }) })
        : method === "GET" && !id
          ? pagesSchema
          : pageSchema;
  const result = await serverApiClient.request(
    `${section ? `/admin/content-pages/${section}` : "/admin/governance-pages"}${id ? `/${id}` : ""}`,
    {
      method,
      authorization: `Bearer ${token}`,
      body,
      responseSchema: schema,
      cache: "no-store",
      timeoutMs: id === "assets" ? 3_600_000 : 10_000,
    },
  );
  return Response.json(result, {
    status: result.success
      ? method === "POST"
        ? 201
        : 200
      : (result.error.status ?? 503),
  });
}
