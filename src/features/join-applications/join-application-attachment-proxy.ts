import { isJoinApplicationType } from "./join-applications.contracts";
import { createBackendUrl } from "@/core/api/laravel-url";

type Dependencies = {
  backendApiUrl: string | undefined;
  fetch: typeof globalThis.fetch;
};

const safeContentTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/octet-stream",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function failure(status: number, code: string, message: string): Response {
  return Response.json(
    { success: false, error: { code, message } },
    { status, headers: { "cache-control": "private, no-store, max-age=0", vary: "Cookie" } },
  );
}

function validId(value: string): boolean {
  return /^[1-9]\d*$/.test(value);
}

export async function proxyApplicationAttachment(
  applicationId: string,
  attachmentId: string,
  request: Request,
  token: string | undefined,
  dependencies: Dependencies,
  type: string = "guides",
): Promise<Response> {
  if (!token) return failure(401, "AUTH_SESSION_EXPIRED", "Session expired.");
  if (!isJoinApplicationType(type) || !validId(applicationId) || !validId(attachmentId)) {
    return failure(404, "RESOURCE_NOT_FOUND", "Attachment not found.");
  }
  if (!dependencies.backendApiUrl) {
    return failure(503, "BACKEND_UNAVAILABLE", "File service unavailable.");
  }

  let url: URL;
  try {
    url = createBackendUrl(
      dependencies.backendApiUrl,
      `/admin/join-applications/${type}/${applicationId}/attachments/${attachmentId}`,
    );
  } catch {
    return failure(503, "BACKEND_UNAVAILABLE", "File service unavailable.");
  }

  let upstream: Response;
  try {
    upstream = await dependencies.fetch(url, {
      method: "GET",
      headers: { accept: "application/pdf,image/jpeg,image/png,image/webp,application/octet-stream", authorization: `Bearer ${token}` },
      cache: "no-store",
      redirect: "manual",
      signal: request.signal,
    });
  } catch {
    return failure(502, "BACKEND_UNAVAILABLE", "File service unavailable.");
  }

  const contentType = upstream.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (!upstream.ok || !upstream.body || !contentType || !safeContentTypes.has(contentType)) {
    await upstream.body?.cancel().catch(() => undefined);
    if ([401, 403, 404].includes(upstream.status)) {
      return failure(upstream.status, upstream.status === 401 ? "AUTH_SESSION_EXPIRED" : upstream.status === 403 ? "AUTH_FORBIDDEN" : "RESOURCE_NOT_FOUND", upstream.status === 404 ? "Attachment not found." : "Access denied.");
    }
    return failure(502, "BACKEND_UNAVAILABLE", "File service unavailable.");
  }

  const headers = new Headers({
    "cache-control": "private, no-store, max-age=0",
    "content-type": contentType,
    "x-content-type-options": "nosniff",
    "content-security-policy": "sandbox",
    vary: "Cookie",
  });
  for (const name of ["content-disposition", "content-length"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (!headers.has("content-disposition")) headers.set("content-disposition", "attachment");

  return new Response(upstream.body, { status: upstream.status, headers });
}
