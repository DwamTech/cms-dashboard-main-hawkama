import { serverApiClient } from "@/core/api/server-api-client";
import { toTourismHttpResponse, tourismGetBff, tourismInputs, tourismMutationBff, tourismSchemas } from "@/features/tourism/application/tourism-admin-bff.core";
import { disabledTourismResponse, invalidTourismOriginResponse } from "@/features/tourism/application/tourism-admin-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

export const runtime = "nodejs";
export async function GET(request: Request, context: { params: Promise<{ tour: string }> }) {
  const disabled = disabledTourismResponse(); if (disabled) return disabled;
  return toTourismHttpResponse(await tourismGetBff(`guide-tours/${(await context.params).tour}`, tourismSchemas.tour, serverApiClient, createAuthBffRequestContext(request).token));
}
export async function PATCH(request: Request, context: { params: Promise<{ tour: string }> }) {
  const disabled = disabledTourismResponse(); if (disabled) return disabled;
  if (!isSameOriginMutation(request)) return invalidTourismOriginResponse();
  return toTourismHttpResponse(await tourismMutationBff(`guide-tours/${(await context.params).tour}`, "PATCH", request, tourismSchemas.tour, tourismInputs.tourUpdateSchema, serverApiClient, createAuthBffRequestContext(request).token));
}
