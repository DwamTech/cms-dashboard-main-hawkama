import { governanceRequest } from "@/features/governance/bff";
export const runtime = "nodejs";
type Context = { params: Promise<{ section: string }> };
async function handle(request: Request, context: Context) {
  return governanceRequest(request, undefined, (await context.params).section);
}
export const GET = handle;
export const POST = handle;
