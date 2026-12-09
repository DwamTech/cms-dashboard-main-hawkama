import { serverEnv } from "@/core/env/server";
import { proxyApplicationAttachment } from "@/features/join-applications/join-application-attachment-proxy";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ type: string; id: string; attachment: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  const { type, id, attachment } = await context.params;
  return proxyApplicationAttachment(
    id,
    attachment,
    request,
    createAuthBffRequestContext(request).token,
    { backendApiUrl: serverEnv.BACKEND_API_URL, fetch: globalThis.fetch },
    type,
  );
}
