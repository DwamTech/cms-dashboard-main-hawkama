import { governanceRequest } from "@/features/governance/bff";
export const runtime = "nodejs";
export const maxDuration = 3600;
type Context = { params: Promise<{ id: string }> };
async function handle(request: Request, context: Context) {
  return governanceRequest(request, (await context.params).id);
}
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
