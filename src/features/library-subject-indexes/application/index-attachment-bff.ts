import { serverApiClient } from "@/core/api/server-api-client";
import { apiFailure } from "@/core/api/api-response";
import { subjectIndexDetailResponseSchema } from "@/features/library-subject-indexes/domain/subject-indexes.schemas";
import {
  libraryIndexTypeFromRequest,
  unavailableSubjectIndexesResponse,
  unsafeSubjectIndexesMutationResponse,
} from "@/features/library-subject-indexes/application/subject-indexes-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

type Context = { params: Promise<{ id: string }> };
type Attachment = "pdf" | "word";

export async function handleIndexAttachment(request: Request, context: Context, method: "POST" | "DELETE", attachment: Attachment) {
  const unavailable = unavailableSubjectIndexesResponse(request);
  if (unavailable) return unavailable;
  const unsafe = unsafeSubjectIndexesMutationResponse(request);
  if (unsafe) return unsafe;
  const token = createAuthBffRequestContext(request).token;
  if (!token) return Response.json(apiFailure("AUTH_SESSION_EXPIRED", { status: 401 }), { status: 401 });
  const { id } = await context.params;
  if (!/^[1-9]\d*$/.test(id)) return Response.json(apiFailure("VALIDATION_FAILED", { status: 404 }), { status: 404 });
  let body: FormData | undefined;
  if (method === "POST") {
    try {
      const incoming = await request.formData();
      const file = incoming.get(attachment);
      if (!(file instanceof File) || file.size === 0 || file.size > 20 * 1024 * 1024 || (attachment === "word" ? !file.name.toLowerCase().endsWith(".docx") : (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")))) {
        return Response.json(apiFailure("VALIDATION_FAILED", { status: 422 }), { status: 422 });
      }
      body = new FormData();
      body.set(attachment, file);
    } catch {
      return Response.json(apiFailure("REQUEST_BODY_INVALID", { status: 400 }), { status: 400 });
    }
  }
  const result = await serverApiClient.request(`/admin/library-subject-indexes/${id}/${attachment}`, {
    method,
    authorization: `Bearer ${token}`,
    query: { type: libraryIndexTypeFromRequest(request) },
    ...(body ? { body } : {}),
    responseSchema: subjectIndexDetailResponseSchema,
    cache: "no-store",
    timeoutMs: 60_000,
  });
  return Response.json(result, { status: result.success ? 200 : (result.error.status ?? 503), headers: { "cache-control": "no-store" } });
}
