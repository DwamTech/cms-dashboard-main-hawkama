import { createBackendUrl } from "@/core/api/laravel-url";

const allowedFields = new Set([
  "additional_files_path",
  "identity_image_path",
  "academic_qualification_path",
  "cv_path",
  "recommendation_path",
  "closure_receipt_path",
  "project_report_path",
]);

const institutionalFields = new Set([
  "license_certificate_path",
  "support_letter_path",
  "project_file_path",
  "operational_plan_path",
  "bank_certificate_path",
  "closure_receipt_path",
  "project_report_path",
  "support_letter_response_path",
]);

type Dependencies = {
  backendApiUrl: string | undefined;
  fetch: typeof globalThis.fetch;
};

function failure(status: number, code: string, message: string): Response {
  return Response.json(
    { success: false, error: { code, message } },
    {
      status,
      headers: {
        "cache-control": "private, no-store, max-age=0",
        vary: "Cookie",
      },
    },
  );
}

export async function proxySupportRequestFile(
  id: string,
  field: string,
  request: Request,
  token: string | undefined,
  dependencies: Dependencies,
  kind: "individual" | "institutional" = "individual",
): Promise<Response> {
  if (!token) return failure(401, "AUTH_SESSION_EXPIRED", "Session expired.");
  if (
    !/^[1-9]\d*$/.test(id) ||
    !(kind === "institutional" ? institutionalFields : allowedFields).has(field)
  )
    return failure(404, "RESOURCE_NOT_FOUND", "File not found.");
  if (!dependencies.backendApiUrl)
    return failure(503, "BACKEND_UNAVAILABLE", "File service unavailable.");

  let url: URL;
  try {
    url = createBackendUrl(
      dependencies.backendApiUrl,
      kind === "institutional"
        ? `/admin/support/institutional/requests/${id}/files/${field}`
        : `/admin/support-requests/individual/${id}/files/${field}`,
    );
  } catch {
    return failure(503, "BACKEND_UNAVAILABLE", "File service unavailable.");
  }

  let upstream: Response;
  try {
    upstream = await dependencies.fetch(url, {
      headers: {
        accept: "application/pdf,image/*,application/octet-stream",
        authorization: `Bearer ${token}`,
      },
      cache: "no-store",
      redirect: "manual",
      signal: request.signal,
    });
  } catch {
    return failure(502, "BACKEND_UNAVAILABLE", "File service unavailable.");
  }

  if (!upstream.ok || !upstream.body) {
    if (upstream.status === 401)
      return failure(401, "AUTH_SESSION_EXPIRED", "Session expired.");
    if (upstream.status === 403)
      return failure(403, "AUTH_FORBIDDEN", "Access denied.");
    if (upstream.status === 404)
      return failure(404, "RESOURCE_NOT_FOUND", "File not found.");
    return failure(502, "BACKEND_UNAVAILABLE", "File service unavailable.");
  }

  const headers = new Headers({
    "cache-control": "private, no-store, max-age=0",
    "content-type":
      upstream.headers.get("content-type") ?? "application/octet-stream",
    "x-content-type-options": "nosniff",
    vary: "Cookie",
  });
  for (const name of [
    "content-disposition",
    "content-length",
    "content-security-policy",
  ]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (!headers.has("content-disposition"))
    headers.set("content-disposition", "inline");

  return new Response(upstream.body, { status: 200, headers });
}
