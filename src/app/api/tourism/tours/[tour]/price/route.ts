import { serverApiClient } from "@/core/api/server-api-client";
import { toTourismHttpResponse, tourismInputs, tourismMutationBff, tourismSchemas } from "@/features/tourism/application/tourism-admin-bff.core";
import { disabledTourismResponse, invalidTourismOriginResponse } from "@/features/tourism/application/tourism-admin-bff.route";
import { createAuthBffRequestContext } from "@/server/auth-bff/route-context";
import { isSameOriginMutation } from "@/server/security/same-origin-request";

export const runtime = "nodejs";
export async function PATCH(request: Request, context: { params: Promise<{ tour: string }> }) {
  const disabled = disabledTourismResponse(); if (disabled) return disabled;
  if (!isSameOriginMutation(request)) return invalidTourismOriginResponse();
  return toTourismHttpResponse(await tourismMutationBff(`guide-tours/${(await context.params).tour}/price`, "PATCH", request, tourismSchemas.price, tourismInputs.priceSchema, serverApiClient, createAuthBffRequestContext(request).token));
}
