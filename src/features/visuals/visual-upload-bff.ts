import "server-only";
import { serverApiClient } from "@/core/api/server-api-client";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";
import { visualMutationSchema } from "./domain/visuals.schemas";

export async function uploadVisual(
  request: Request,
  id?: string,
  chunked = false,
) {
  const token = createAuthBffRequestContext(request).token;
  if (!token)
    return Response.json(
      { success: false, error: { message: "انتهت الجلسة." } },
      { status: 401 },
    );
  if (!isSameOriginMutation(request))
    return new Response(null, { status: 403 });
  if (id && !/^[1-9]\d*$/.test(id)) return new Response(null, { status: 404 });
  if (
    !request.body ||
    !request.headers.get("content-type")?.startsWith("multipart/form-data;")
  )
    return new Response(null, { status: 400 });
  const headers = new Headers();
  for (const name of ["content-type", "content-length"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const result = await serverApiClient.request(
    chunked ? "/visual-upload-chunks" : `/visuals${id ? `/${id}` : ""}`,
    {
      method: "POST",
      bodyStream: request.body,
      headers,
      authorization: `Bearer ${token}`,
      ...(chunked ? {} : { responseSchema: visualMutationSchema }),
      cache: "no-store",
      timeoutMs: 3600000,
      signal: request.signal,
    },
  );
  return Response.json(result, {
    status: result.success ? (id ? 200 : 201) : (result.error.status ?? 503),
  });
}
