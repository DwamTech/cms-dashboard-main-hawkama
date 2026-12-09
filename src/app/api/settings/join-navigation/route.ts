import { z } from "zod";
import { joinApplicationTypeSchema } from "@/features/join-applications/join-applications.contracts";
import { getServerAuthState } from "@/server/dal/app-auth-guards";
import { writeJoinNavigation } from "@/server/modules/join-navigation";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

export const runtime = "nodejs";

const inputSchema = z.strictObject({ type: joinApplicationTypeSchema, visible: z.boolean() });
const fail = (status: number) => Response.json({ success: false }, { status, headers: { "cache-control": "no-store" } });

export async function PATCH(request: Request) {
  if (!isSameOriginMutation(request)) return fail(403);
  const auth = await getServerAuthState();
  if (auth.status === "unavailable") return fail(503);
  if (auth.status === "unauthenticated") return fail(401);
  if (auth.admin.isDeveloper !== true) return fail(403);

  const input = inputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return fail(422);
  try {
    await writeJoinNavigation(input.data.type, input.data.visible);
  } catch {
    return fail(503);
  }
  return Response.json({ success: true }, { headers: { "cache-control": "no-store" } });
}
