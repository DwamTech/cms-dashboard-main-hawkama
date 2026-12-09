import { createBackendUrl } from "@/core/api/laravel-url";
import { isGovernanceType } from "./governance.contracts";
export async function proxyGovernanceFile(
  request: Request,
  type: string,
  id: string,
  token: string | undefined,
  enabled: boolean,
  backend: string | undefined,
  fetcher = fetch,
): Promise<Response> {
  const fail = (status: number) =>
    new Response(null, {
      status,
      headers: { "cache-control": "private, no-store" },
    });
  if (!enabled || !isGovernanceType(type) || !/^[1-9]\d*$/.test(id))
    return fail(404);
  if (!token) return fail(401);
  if (!backend) return fail(503);
  const download = new URL(request.url).searchParams.get("download") === "1";
  try {
    const url = createBackendUrl(backend, `/admin/documents/${id}/file`, {
      governance_type: type,
      ...(download ? { download: 1 } : {}),
    });
    const headers = new Headers({
      authorization: `Bearer ${token}`,
      accept: "application/pdf",
    });
    const range = request.headers.get("range");
    if (range && /^bytes=(?:\d+-\d*|-\d+)$/.test(range))
      headers.set("range", range);
    const response = await fetcher(url, {
      headers,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(30_000),
    });
    if (
      !response.ok ||
      !response.body ||
      response.headers.get("content-type")?.split(";")[0] !== "application/pdf"
    ) {
      await response.body?.cancel();
      return fail(
        [401, 403, 404, 416].includes(response.status) ? response.status : 502,
      );
    }
    const output = new Headers({
      "content-type": "application/pdf",
      "cache-control": "private, no-store",
      vary: "Cookie",
      "x-content-type-options": "nosniff",
      "x-frame-options": "SAMEORIGIN",
      "content-security-policy": "sandbox",
      "content-disposition": `${download ? "attachment" : "inline"}; filename="document-${id}.pdf"`,
    });
    for (const key of ["content-length", "content-range", "accept-ranges"]) {
      const value = response.headers.get(key);
      if (value) output.set(key, value);
    }
    return new Response(response.body, {
      status: response.status,
      headers: output,
    });
  } catch {
    return fail(502);
  }
}
