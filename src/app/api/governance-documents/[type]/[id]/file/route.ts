import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { serverEnv } from "@/core/env/server";
import { governanceDeployment } from "@/features/governance/governance.server";
import { proxyGovernanceFile } from "@/features/governance/governance-file-proxy";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ type: string; id: string }> };
export async function GET(request: Request, context: Context) {
  let token: string | undefined;
  try {
    token = createAuthBffRequestContext(request).token;
  } catch {
    /* invalid session */
  }
  const { type, id } = await context.params;
  return proxyGovernanceFile(
    request,
    type,
    id,
    token,
    governanceDeployment.documents,
    serverEnv.BACKEND_API_URL,
  );
}
