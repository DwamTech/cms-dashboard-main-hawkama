import { z } from "zod";
import { serverApiClient } from "@/core/api/server-api-client";
import { disabledTourismResponse } from "@/features/tourism/application/tourism-admin-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  const disabled = disabledTourismResponse();
  if (disabled) return disabled;
  const token = createAuthBffRequestContext(request).token;
  if (!token) return Response.json({ success: false }, { status: 401 });

  const search = new URL(request.url).searchParams.get("search")?.trim();
  const result = await serverApiClient.request("/admin/tourism/guides", {
    authorization: `Bearer ${token}`,
    ...(search ? { query: { search } } : {}),
    responseSchema: z.array(z.object({ id: z.number(), name: z.string() }).passthrough()),
    cache: "no-store",
  });
  return Response.json(result, {
    status: result.success ? 200 : (result.error.status ?? 503),
    headers: { "cache-control": "no-store" },
  });
}
