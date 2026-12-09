import { serverApiClient } from "@/core/api/server-api-client";
import { disabledTourismResponse } from "@/features/tourism/application/tourism-admin-bff.route";
import { tourismGetBff, tourismSchemas } from "@/features/tourism/application/tourism-admin-bff.core";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  const disabled = disabledTourismResponse();
  if (disabled) return disabled;
  const result = await tourismGetBff("guide-tours", tourismSchemas.tours, serverApiClient, createAuthBffRequestContext(request).token, request);
  return Response.json(result.body, { status: result.status, headers: { "cache-control": "no-store" } });
}
