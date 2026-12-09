import { createBackendUrl } from "@/core/api/laravel-url";
import { serverEnv } from "@/core/env/server";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export async function GET(request: Request, { params }: { params: Promise<{ kind: string; id: string; format: string }> }) {
  const { kind, id, format } = await params;
  if ((kind !== "ijazat" && kind !== "hadith-discussions") || !/^[1-9]\d*$/.test(id) || !["pdf", kind === "ijazat" ? "video" : "word"].includes(format)) return new Response(null, { status: 404 });
  const { token } = createAuthBffRequestContext(request);
  if (!token) return new Response(null, { status: 401 });
  if (!serverEnv.BACKEND_API_URL) return new Response(null, { status: 503 });
  const upstreamHeaders = new Headers({ Authorization: "Bearer " + token });
  for (const name of ["Range", "If-Range"]) {
    const value = request.headers.get(name);
    if (value) upstreamHeaders.set(name, value);
  }
  const response = await fetch(createBackendUrl(serverEnv.BACKEND_API_URL, "/admin/" + kind + "/" + id + "/attachments/" + format), {
    headers: upstreamHeaders, cache: "no-store", signal: request.signal,
  }).catch(() => null);
  if (!response || (!response.ok && response.status !== 416)) return new Response(null, { status: response?.status ?? 502 });
  const headers = new Headers({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
  for (const header of ["Content-Type", "Content-Disposition", "Content-Length", "Accept-Ranges", "Content-Range", "Last-Modified"]) {
    const value = response.headers.get(header);
    if (value) headers.set(header, value);
  }
  return new Response(response.body, { headers, status: response.status });
}
