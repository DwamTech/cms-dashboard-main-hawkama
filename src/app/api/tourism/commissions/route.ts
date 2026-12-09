import { serverApiClient } from "@/core/api/server-api-client";
import { toTourismHttpResponse, tourismGetBff, tourismSchemas } from "@/features/tourism/application/tourism-admin-bff.core";
import { disabledTourismResponse } from "@/features/tourism/application/tourism-admin-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";

export const runtime = "nodejs";
export async function GET(request: Request) {
  const disabled = disabledTourismResponse(); if (disabled) return disabled;
  return toTourismHttpResponse(await tourismGetBff("commissions", tourismSchemas.commissionList, serverApiClient, createAuthBffRequestContext(request).token));
}
