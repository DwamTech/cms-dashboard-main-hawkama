import { serverApiClient } from "@/core/api/server-api-client";
import {
  editorImageMaxBytes,
  editorImageResponse,
  editorImageScopes,
  type EditorImageScope,
} from "@/features/articles/components/editor-image";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ scope: string }> },
) {
  const token = createAuthBffRequestContext(request).token;
  if (!token) return new Response(null, { status: 401 });
  if (!isSameOriginMutation(request))
    return new Response(null, { status: 403 });

  const { scope } = await context.params;
  if (!Object.hasOwn(editorImageScopes, scope))
    return new Response(null, { status: 404 });

  const contentType = request.headers.get("content-type");
  if (!request.body || !contentType?.startsWith("multipart/form-data;")) {
    return new Response(null, { status: 415 });
  }
  const length = request.headers.get("content-length");
  if (Number(length) > editorImageMaxBytes + 4096) {
    return new Response(null, { status: 413 });
  }

  const result = await serverApiClient.request(
    editorImageScopes[scope as EditorImageScope],
    {
      method: "POST",
      authorization: `Bearer ${token}`,
      headers: {
        "content-type": contentType,
        ...(length ? { "content-length": length } : {}),
      },
      bodyStream: request.body,
      timeoutMs: 40_000,
      cache: "no-store",
      responseSchema: editorImageResponse,
    },
  );

  return Response.json(result, {
    status: result.success ? 201 : (result.error.status ?? 503),
    headers: { "cache-control": "private, no-store" },
  });
}
