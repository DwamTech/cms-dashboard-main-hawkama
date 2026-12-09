import { createBackendUrl } from "@/core/api/laravel-url";
import { imageMimes, videoMimes } from "./media.contracts";

type Dependencies = {
  baseUrl: string | undefined;
  token: string | undefined;
  fetch: typeof globalThis.fetch;
};

/** Fixed attachment identifiers only. The backend enforces project-view authority. */
export async function projectMediaFile(
  request: Request,
  project: string,
  media: string,
  dependencies: Dependencies,
) {
  const failure = (status: number) =>
    new Response(null, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  if (!dependencies.token) return failure(401);
  if (!/^[1-9]\d{0,18}$/.test(project) || !/^[1-9]\d{0,18}$/.test(media))
    return failure(404);
  if (!dependencies.baseUrl) return failure(503);
  let upstream: Response;
  const connection = new AbortController();
  const timeout = setTimeout(() => connection.abort(), 10_000);
  try {
    const headers = new Headers({
      Authorization: `Bearer ${dependencies.token}`,
    });
    for (const name of ["range", "if-range"]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    upstream = await dependencies.fetch(
      createBackendUrl(
        dependencies.baseUrl,
        `/admin/donation-projects/${project}/media/${media}/file`,
      ),
      {
        headers,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.any([request.signal, connection.signal]),
      },
    );
  } catch {
    return failure(502);
  } finally {
    // Bound waiting for headers, not the lifetime of a long video stream.
    clearTimeout(timeout);
  }
  if ([401, 403, 404, 416].includes(upstream.status)) {
    const response = failure(upstream.status);
    const range = upstream.headers.get("content-range");
    if (upstream.status === 416 && range && /^bytes \*\/\d+$/.test(range))
      response.headers.set("Content-Range", range);
    return response;
  }
  const mime = upstream.headers.get("content-type")?.split(";")[0]?.trim();
  if (
    ![200, 206].includes(upstream.status) ||
    !upstream.body ||
    !mime ||
    ![...imageMimes, ...videoMimes].includes(mime)
  )
    return failure(502);
  const headers = new Headers({
    "Content-Type": mime,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  for (const name of ["content-length", "content-range", "accept-ranges"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
