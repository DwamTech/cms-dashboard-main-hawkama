import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { serverEnv } from "@/core/env/server";
import { proxyPublicationMedia } from "@/features/publication-media/file-proxy";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  let token: string | undefined;
  try { token = createAuthBffRequestContext(request).token; } catch { /* invalid session */ }
  const { id } = await context.params;
  return proxyPublicationMedia(request, id, token, serverEnv.BACKEND_API_URL);
}
export const HEAD = GET;
