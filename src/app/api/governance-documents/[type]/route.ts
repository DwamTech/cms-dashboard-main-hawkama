import { serverApiClient } from "@/core/api/server-api-client";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { governanceDeployment } from "@/features/governance/governance.server";
import { governanceBff } from "@/features/governance/governance-bff.core";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
type Context = { params: Promise<{ type: string }> };
async function handle(request: Request, context: Context) {
  let token: string | undefined;
  try {
    token = createAuthBffRequestContext(request).token;
  } catch {
    /* malformed cookies stay unauthenticated */
  }
  return governanceBff(
    request,
    (await context.params).type,
    undefined,
    token,
    governanceDeployment.documents,
    serverApiClient,
  );
}
export { handle as GET, handle as POST };
