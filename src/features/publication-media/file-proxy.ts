import { createBackendUrl } from "@/core/api/laravel-url";

export async function proxyPublicationMedia(
  request: Request, id: string, token: string | undefined,
  backend: string | undefined, fetcher = fetch,
): Promise<Response> {
  const fail = (status: number) => new Response(null, { status, headers: { "cache-control": "private, no-store", vary: "Cookie", "x-content-type-options": "nosniff" } });
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) return fail(404);
  if (!token) return fail(401);
  if (!backend) return fail(503);
  const range = request.headers.get("range");
  if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return fail(416);
  try {
    // Fixed Backend path only; cookies and caller-supplied origins/URLs are never forwarded.
    const headers = new Headers({ authorization: "Bearer " + token, accept: "*/*" });
    if (range) headers.set("range", range);
    const response = await fetcher(createBackendUrl(backend, "/admin/publication-media/" + id), {
      method: request.method === "HEAD" ? "HEAD" : "GET", headers,
      cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(3_600_000),
    });
    const mime = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (!response.ok || (!response.body && request.method !== "HEAD") || !mime || ["text/html", "application/json"].includes(mime)) {
      await response.body?.cancel();
      return fail([401, 403, 404, 416].includes(response.status) ? response.status : 502);
    }
    const output = new Headers({ "content-type": mime, "cache-control": "private, no-store", vary: "Cookie", "x-content-type-options": "nosniff", "content-security-policy": "sandbox" });
    for (const key of ["content-length", "content-range", "accept-ranges", "content-disposition"]) {
      const value = response.headers.get(key);
      if (value) output.set(key, value);
    }
    return new Response(request.method === "HEAD" ? null : response.body, { status: response.status, headers: output });
  } catch { return fail(502); }
}
