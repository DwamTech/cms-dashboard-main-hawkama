import { serverEnv } from "@/core/env/server";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { projectMediaFile } from "@/features/donations/project-media/media-file.core";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string; mediaId: string }> },
) {
  const { id, mediaId } = await context.params;
  return projectMediaFile(request, id, mediaId, {
    baseUrl: serverEnv.BACKEND_API_URL,
    token: createAuthBffRequestContext(request).token,
    fetch: globalThis.fetch,
  });
}
