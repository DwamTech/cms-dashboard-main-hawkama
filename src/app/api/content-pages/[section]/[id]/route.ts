import { governanceRequest } from "@/features/governance/bff";
export const runtime = "nodejs";
export const maxDuration = 120;
type Context = { params: Promise<{ section: string; id: string }> };
async function handle(request: Request, context: Context) {
  const { section, id } = await context.params;
  return governanceRequest(request, id, section);
}
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
